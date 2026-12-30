package com.svp.tracker.finance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class RobinhoodYtdCheckServiceTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void sidecarParseKeepsBrokerYtdAndOpenMark() throws Exception {
        var root = mapper.readTree(
                """
                {
                  "as_of": "2026-09-30",
                  "account_value": "275906.60",
                  "equity_value": "475866.55",
                  "cash": "-199959.95",
                  "buying_power": "40.05",
                  "realized_ytd": "323377.61",
                  "realized_equity": "90037.49",
                  "realized_option": "233613",
                  "realized_crypto": "-272.88",
                  "realized_calendar_day": "1330.89",
                  "realized_app_day": "11876.88",
                  "app_day_trades": 5,
                  "positions": [
                    {"symbol": "MRNA", "quantity": "2323", "average_buy_price": "191.13"}
                  ],
                  "recent_closes": [
                    {"timestamp": "2026-09-30T04:31:48Z", "symbol": "HOOD", "side": "sell",
                     "quantity": "982", "price": "119.08", "realized": "1330.89"}
                  ],
                  "warnings": []
                }
                """);
        var dto = RobinhoodYtdCheckService.fromSidecar(root, 2026, LocalDate.of(2026, 9, 30), Instant.parse("2026-09-30T05:16:00Z"));
        assertEquals(0, new BigDecimal("323377.61").compareTo(dto.realizedYtd()));
        assertEquals(0, new BigDecimal("233613.00").compareTo(dto.realizedOption()));
        assertEquals(0, new BigDecimal("11876.88").compareTo(dto.realizedAppDay()));
        assertEquals(1, dto.positions().size());
        assertEquals("MRNA", dto.positions().get(0).symbol());
        assertTrue(dto.openUnrealized().compareTo(BigDecimal.ZERO) > 0);
        assertEquals(0, dto.realizedYtd().add(dto.openUnrealized()).compareTo(dto.impliedYtdTotal()));
        assertEquals("HOOD", dto.recentCloses().get(0).symbol());
        assertTrue(dto.live());
    }

    @Test
    void optionLotsKeepTheirContractCostAndOpenMark() throws Exception {
        var root = mapper.readTree(
                """
                {
                  "equity_value": "0.00",
                  "realized_ytd": "193299.53",
                  "positions": [
                    {"symbol": "MRNA $240 CALL 2027-02-19", "quantity": "5", "average_buy_price": "39.15",
                     "cost": "19575.00", "unrealized": "-210.00"}
                  ]
                }
                """);
        var dto = RobinhoodYtdCheckService.fromSidecar(root, 2026, LocalDate.of(2026, 12, 29), Instant.parse("2026-12-30T03:32:00Z"));
        assertEquals(0, new BigDecimal("19575.00").compareTo(dto.positions().get(0).cost()));
        assertEquals(0, new BigDecimal("-210.00").compareTo(dto.openUnrealized()));
        assertEquals(0, new BigDecimal("193089.53").compareTo(dto.impliedYtdTotal()));
        assertEquals("MRNA $240 CALL 2027-02-19", dto.positions().get(0).symbol());
    }

    @Test
    void snapshotOptionHoldingsKeepCostMarkAndReadableName() {
        var positions = RobinhoodYtdCheckService.readHoldings(
                """
                [{"symbol":"MRNA","positionType":"option","quantity":5.000000,"averageBuyPrice":39.1500,
                  "costBasis":19575.00,"unrealizedPnL":-210.00,"chainSymbol":"MRNA","optionType":"long",
                  "expirationDate":[2027,2,19]}]
                """,
                BigDecimal.ZERO);
        assertEquals(1, positions.size());
        assertEquals("MRNA option 2027-02-19", positions.get(0).symbol());
        assertEquals(0, new BigDecimal("19575.00").compareTo(positions.get(0).cost()));
        assertEquals(0, new BigDecimal("-210.00").compareTo(positions.get(0).unrealized()));
    }
}
