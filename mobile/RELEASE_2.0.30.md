# Android 2.0.30 — durable attendance verification photos

- Compress both photos on-device with the common site-configured JPEG policy.
- Persist both evidence files before the first network send; retain challenge identity, timestamp and receipt-based cleanup.
- Prioritize pending check-in, tolerate temporary failures and distinguish queued/review status from confirmed server receipt.
- Reject invalid binary JPEG dimensions and display actual JPEG file evidence in administrative lists and CSV.
- Real-device authenticated upload verification remains required.
