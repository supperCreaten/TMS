package com.tms.system.order.domain.enums;

import lombok.Getter;

/**
 * 订单货物到货确认状态（客户侧按货物确认）
 */
@Getter
public enum CargoReceiveStatus {
    /** 未到货 */
    PENDING("pending", "未到货"),
    /** 司机已送达，待客户确认 */
    DELIVERED("delivered", "待确认"),
    /** 客户已确认收货 */
    CONFIRMED("confirmed", "已确认");

    private final String code;
    private final String info;

    CargoReceiveStatus(String code, String info) {
        this.code = code;
        this.info = info;
    }

    public static CargoReceiveStatus fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        for (CargoReceiveStatus status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }

    public static String getInfoByCode(String code) {
        CargoReceiveStatus status = fromCode(code);
        return status != null ? status.info : code;
    }
}
