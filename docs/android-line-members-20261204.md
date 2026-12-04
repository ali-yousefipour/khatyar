# My lines: fleet and driver detail

Counters in `MyAllowedLinesScreen.js` open an RTL modal with loading, empty, retry and bounded 50-item pagination. Closing the modal or unmounting invalidates outstanding results. The existing counts and their semantics remain unchanged.

`GET /api/my/lines/{id}/members` authorizes against the signed-in user's `user_lines` assignment before reading records. It accepts only fleet/beneficiary/helper and bounded integer pages; returns vehicle plate/model or driver names only. It follows the same `vehicles.line_id` and `vehicle_drivers.role` relationships as the counters. It does not disclose phone numbers or national identifiers. Temporary assignments are not added to these counts or lists.

`my_line_members_test.php` validates assigned-line authorization, bounded pagination and rejected invalid input. Device acceptance remains pending until backend deployment and corrected APK installation.
