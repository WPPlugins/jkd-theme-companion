<?php

declare(strict_types=1);

namespace JkdToolkit\Support\Contracts;

/**
 * The push side of the local notification manager.
 *
 * Defined in core-app - like {@see LicenseGateInterface} - so the
 * {@see \JkdToolkit\Notices} facade can resolve the manager from the container
 * WITHOUT referencing a module class. The notifications module
 * (packages/base/module-notifications) binds its NotificationsService to this
 * interface; when the module is absent the facade sees no binding and no-ops.
 *
 * Read/state operations (inbox listing, read/unread, banner dismissal) are NOT
 * part of this contract - they belong to the module's own service + REST layer.
 * This interface is intentionally the minimal write surface a cross-module
 * caller needs.
 */
interface NotificationsManagerInterface
{
    /**
     * Push a notification. Anti-duplicate by unique key: a second push with an
     * already-present key is skipped. Returns true when stored, false when
     * skipped/duplicate/empty.
     *
     * Recognised $args keys:
     *   type   string  info|success|warning|error (default info)
     *   title  string  short headline
     *   body   string  longer text
     *   action array   ['label' => string, 'url' => string]
     *   banner bool     also surface in the top NoticeBar (default false)
     *   dismissable bool   false = the banner has no close button (default true)
     *   key    string  unique key for dedupe + clear (default md5 of content)
     *   source string  originating module slug (provenance, optional)
     *
     * @param array<string, mixed> $args
     */
    public function push(array $args): bool;

    /**
     * Programmatically retract the notification carrying $key (e.g. a module
     * resolved the condition that prompted it). No-op when no match exists.
     */
    public function clear(string $key): void;
}
