package com.localcall.core.common

/**
 * Error codes shared with JavaScript.
 *
 * [wire] is the text that crosses the bridge. The TypeScript list in
 * `src/shared/errors/errorCodes.ts` mirrors this enum: keep both in step.
 */
enum class ErrorCode(val wire: String) {
    UNKNOWN("E_UNKNOWN"),
    INVALID_STATE("E_INVALID_STATE"),
    INVALID_ARGUMENT("E_INVALID_ARGUMENT"),
    NOT_CONNECTED("E_NOT_CONNECTED"),
    ALREADY_RUNNING("E_ALREADY_RUNNING"),
    SERVER_START_FAILED("E_SERVER_START_FAILED"),
    CONNECT_FAILED("E_CONNECT_FAILED"),
    CONNECT_TIMEOUT("E_CONNECT_TIMEOUT"),
    CONNECTION_LOST("E_CONNECTION_LOST"),
    HOST_CLOSED("E_HOST_CLOSED"),
    ROOM_NOT_FOUND("E_ROOM_NOT_FOUND"),
    ROOM_FULL("E_ROOM_FULL"),
    VERSION_MISMATCH("E_VERSION_MISMATCH"),
    PERMISSION_DENIED("E_PERMISSION_DENIED"),
    NO_NETWORK("E_NO_NETWORK"),
    MEDIA_FAILED("E_MEDIA_FAILED"),
}
