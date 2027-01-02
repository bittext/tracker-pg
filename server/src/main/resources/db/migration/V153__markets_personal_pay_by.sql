-- Payable captures keep the date the balance is due.

ALTER TABLE markets_personal_account_capture
    ADD COLUMN pay_by DATE;
