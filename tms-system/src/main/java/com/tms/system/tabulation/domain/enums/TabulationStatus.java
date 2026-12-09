package com.tms.system.tabulation.domain.enums;

import java.util.List;

/**
 * 运单状态（与 tms_waybill.waybill_status 一致）
 */
public enum TabulationStatus {
    /** 待派车 */
    PENDING_DISPATCH("pending_dispatch", "待派车"),
    /** 待发车：车辆和本趟司机已确定 */
    PENDING_DEPART("pending_depart", "待发车"),
    /** 运输中 */
    IN_TRANSIT("in_transit", "运输中"),
    /** 已签收 */
    SIGNED("signed", "已签收"),
    /** 已取消 */
    CANCELED("canceled", "已取消"),
    /** 异常 */
    EXCEPTION("exception", "异常");

    private final String code;
    private final String info;

    TabulationStatus(String code, String info) {
        this.code = code;
        this.info = info;
    }

    public String getCode() {
        return code;
    }

    public String getInfo() {
        return info;
    }

    public static TabulationStatus fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        for (TabulationStatus status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }

    public static String getInfoByCode(String code) {
        TabulationStatus status = fromCode(code);
        return status != null ? status.info : code;
    }

    /**
     * 占用司机的运单状态（待发车、运输中）
     */
    public static List<String> occupiedCodes() {
        return List.of(PENDING_DEPART.getCode(), IN_TRANSIT.getCode());
    }
}
