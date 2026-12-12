package com.tms.system.resource.domain.enums;

import java.util.Arrays;

/**
 * 司机资质认证状态（与运营 status 分离）
 */
public enum DriverCertStatusEnum {
    NONE("none", "未提交"),
    PENDING("pending", "待审核"),
    APPROVED("approved", "已通过"),
    REJECTED("rejected", "已驳回");

    private final String code;
    private final String desc;

    DriverCertStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public String getCode() {
        return code;
    }

    public String getDesc() {
        return desc;
    }

    public static DriverCertStatusEnum getByCode(String code) {
        if (code == null) {
            return null;
        }
        return Arrays.stream(values())
                .filter(item -> item.getCode().equals(code))
                .findFirst()
                .orElse(null);
    }

    public static String getDescByCode(String code) {
        DriverCertStatusEnum item = getByCode(code);
        return item == null ? "" : item.getDesc();
    }
}
