<?php
declare(strict_types=1);

require_once __DIR__.'/ShiftCalc.php';
require_once __DIR__.'/IranCalendar.php';

/**
 * Canonical attendance gate. Off-days use the user's configured Auto Shift
 * rule; other days resolve the assigned schedule and its applicable window.
 */
final class AttendanceGate
{
    private static function result(bool $allowed, string $reason, ?int $shiftId = null, array $extra = []): array
    {
        return $extra + [
            'allowed' => $allowed,
            'ok' => $allowed,
            'reason' => $reason,
            'reason_code' => $reason,
            'shift_id' => $shiftId,
        ];
    }

    private static function autoDecision(?array $auto, int $timestamp, string $kind): array
    {
        if (!$auto || empty($auto['_settings_configured'])) {
            if ($kind !== 'in') {
                return self::result(true, 'no_shift_checkout_open', null, ['source' => 'open_attendance', 'reason_code' => 'no_assigned_shift']);
            }
            return self::result(false, 'auto_shift_required', null, [
                'source' => 'auto_shift',
                'reason_code' => 'auto_shift_not_configured',
                'message' => 'برای ثبت ورود در روز بدون شیفت، قانون شیفت خودکار نقش یا کاربر باید تنظیم شود.',
            ]);
        }
        if (empty($auto['auto_shift_enabled'])) {
            $shiftId = (int)($auto['shift_id'] ?? 0);
            if ($kind !== 'in') {
                return self::result(true, 'auto_shift_disabled_checkout_open', $shiftId, ['source' => 'open_attendance', 'reason_code' => 'no_assigned_shift']);
            }
            return self::result(false, 'auto_shift_disabled', $shiftId, [
                'source' => 'auto_shift',
                'reason_code' => 'auto_shift_disabled',
                'message' => 'قانون شیفت خودکار برای این نقش یا کاربر غیرفعال است؛ ثبت ورود مجاز نیست.',
            ]);
        }
        $shiftId = isset($auto['shift_id']) ? (int)$auto['shift_id'] : 0;
        if ($kind === 'in' && !empty($auto['checkin_any_time'])) {
            return self::result(true, 'auto_shift_any_time', $shiftId, ['source' => 'auto_shift', 'reason_code' => 'auto_shift']);
        }
        // The management panel configures an entry window only. Checkout keeps
        // the existing unrestricted behavior for Auto Shift.
        if ($kind !== 'in') {
            return self::result(true, 'auto_shift_checkout_unrestricted', $shiftId, ['source' => 'auto_shift', 'reason_code' => 'auto_shift']);
        }
        $from = ShiftCalc::hm($auto['allowed_checkin_from'] ?? null);
        $to = ShiftCalc::hm($auto['allowed_checkin_to'] ?? null);
        if ($from === null || $to === null) {
            return self::result(false, 'auto_shift_window_not_configured', $shiftId, [
                'source' => 'auto_shift',
                'reason_code' => 'auto_shift_window_not_configured',
                'message' => 'بازه مجاز ورود برای شیفت خودکار تعریف نشده است؛ ثبت ورود بسته است.',
            ]);
        }
        $minute = (int)date('G', $timestamp) * 60 + (int)date('i', $timestamp);
        if (!ShiftCalc::minuteInWindow($minute, $from, $to)) {
            return self::result(false, 'outside_shift', $shiftId, [
                'source' => 'auto_shift',
                'reason_code' => 'shift_window_violation',
                'message' => 'ثبت ورود خارج از بازه مجاز شیفت خودکار است. بازه مجاز: '
                    .($auto['allowed_checkin_from'] ?? '').' تا '.($auto['allowed_checkin_to'] ?? ''),
            ]);
        }
        return self::result(true, 'within_shift', $shiftId, ['source' => 'auto_shift', 'reason_code' => 'auto_shift']);
    }

    /**
     * Resolver callbacks keep persistence outside the policy while allowing
     * deterministic tests. Holidays and Fridays use the user's Auto Shift rule.
     */
    public static function decide(
        int $userId,
        string $date,
        int $timestamp,
        string $kind,
        ?int $entryTimestamp,
        callable $holidayResolver,
        callable $shiftResolver,
        callable $dayResolver,
        callable $autoResolver
    ): array {
        $holiday = $holidayResolver($date);
        $isHoliday = !empty($holiday['is_official_holiday']) || !empty($holiday['is_manual_holiday']);
        if ($isHoliday || ShiftCalc::isFriday($date)) {
            return self::result(true, 'non_working_day_unrestricted', null, [
                'source' => 'calendar',
                'reason_code' => $isHoliday ? 'holiday_unrestricted' : 'friday_unrestricted',
                'calendar_condition' => $isHoliday ? 'holiday' : 'friday',
            ]);
        }

        $shift = $shiftResolver($userId, $date);
        $shiftId = $shift ? (int)($shift['shift_id'] ?? $shift['id'] ?? 0) : null;
        $type = (string)($shift['type'] ?? '');

        if (!$shift) {
            return self::result(true, 'no_assigned_shift_unrestricted', null, [
                'source' => 'no_assigned_shift',
                'reason_code' => 'no_assigned_shift',
            ]);
        }
        if ($type === 'auto') {
            return self::autoDecision($autoResolver($userId, $date, $shift), $timestamp, $kind);
        }

        $dayRow = $type === 'advanced' ? $dayResolver($shiftId, $date) : null;
        if ($type === 'advanced') {
            if (!$dayRow || !empty($dayRow['is_off'])) {
                return self::result(true, 'assigned_shift_day_unrestricted', $shiftId, [
                    'source' => 'assigned_shift',
                    'reason_code' => 'no_shift_day',
                ]);
            }
            $segments = ShiftCalc::daySegments($shift, $date, $dayRow);
            $cfg = ShiftCalc::parseJson($dayRow['day_config'] ?? null);
            $hasOverall = ShiftCalc::hm($cfg['traffic_start'] ?? null) !== null
                && ShiftCalc::hm($cfg['traffic_end'] ?? null) !== null;
            if (!$segments && !$hasOverall) {
                return self::result(true, 'assigned_shift_day_unrestricted', $shiftId, [
                    'source' => 'assigned_shift',
                    'reason_code' => 'no_shift_day',
                ]);
            }
        } elseif ($type === 'simple' || $type === 'rotating') {
            if (!ShiftCalc::daySegments($shift, $date, null)) {
                return self::result(true, 'assigned_shift_day_unrestricted', $shiftId, [
                    'source' => 'assigned_shift',
                    'reason_code' => 'no_shift_day',
                ]);
            }
        } elseif ($type !== 'floating') {
            return self::result(true, 'assigned_shift_unrestricted', $shiftId, ['source' => 'assigned_shift']);
        }

        $decision = ShiftCalc::calendarRegistration($shift, $date, $dayRow, $timestamp, $kind, $entryTimestamp);
        $allowed = !empty($decision['ok']);
        $reasonCode = !$allowed ? 'shift_window_violation' : ($type === 'advanced' ? 'calendar_shift' : (in_array($type, ['simple','rotating'], true) ? 'simple_shift' : 'calendar_shift'));
        return self::result($allowed, $allowed ? 'within_shift' : 'outside_shift', $shiftId, [
            'source' => 'assigned_shift',
            'reason_code' => $reasonCode,
            'matched_entry' => $decision['matched_entry'] ?? false,
            'message' => $decision['reason'] ?? null,
        ]);
    }
}
