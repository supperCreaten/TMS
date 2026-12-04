package com.tms.system.resource.domain.enums;

import java.util.Arrays;

/**
 * 司机状态。0 保持为空闲，与历史「启用」数据以及派车筛选一致。
 */
public enum DriverStatusEnum {
    IDLE("0", "空闲"),
    LEAVE("1", "请假"),
    REST("2", "休息"),
    ON_DUTY("3", "出车"),
    DISABLED("4", "停用");

    private final String code;
    private final String desc;

    DriverStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public String getCode() {
        return code;
    }

    public String getDesc() {
        return desc;
    }

    public static DriverStatusEnum getByCode(String code) {
        if (code == null) {
            return null;
        }
        return Arrays.stream(values())
                .filter(item -> item.code.equals(code))
                .findFirst()
                .orElse(null);
    }

    public static String getDescByCode(String code) {
        DriverStatusEnum status = getByCode(code);
        return status == null ? "" : status.getDesc();
    }
}
