package com.tms.system.tabulation.domain.enums;

import lombok.Getter;

import java.util.List;

/**
 * 运单状态（与 tms_tabulation.waybill_status 一致）
 */
@Getter
public enum TabulationStatus {
    /** 待派车 */
    PENDING_DISPATCH("pending_dispatch", "待派车"),
    /** 待发车：车辆和本趟司机已确定 */
    PENDING_DEPART("pending_depart", "待发车"),
    /** 运输中 */
    IN_TRANSIT("in_transit", "运输中"),
    /** 待客户确认：司机已送达，等待客户确认收货 */
    PENDING_CONFIRM("pending_confirm", "待客户确认"),
    /** 已签收：本运单货物客户已全部确认 */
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
