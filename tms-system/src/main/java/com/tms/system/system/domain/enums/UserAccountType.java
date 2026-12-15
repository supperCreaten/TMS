package com.tms.system.system.domain.enums;

import lombok.Getter;

/**
 * 用户账号类型。编码与库表 account_type 一致：staff 后台、driver 司机。
 */
@Getter
public enum UserAccountType {
    /** 后台 */
    STAFF("staff", "后台"),
    /** 司机 */
    DRIVER("driver", "司机");

    private final String code;
    private final String info;

    UserAccountType(String code, String info) {
        this.code = code;
        this.info = info;
    }

    /** 是否为该类型 */
    public boolean matches(String code) {
        return this.code.equals(code);
    }

    /**
     * 按编码解析枚举，未知码返回 null
     */
    public static UserAccountType fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        String value = code.trim();
        for (UserAccountType type : values()) {
            if (type.code.equals(value)) {
                return type;
            }
        }
        return null;
    }

    /** 归一成库里的编码，空值/未知默认后台 */
    public static String normalize(String accountType) {
        UserAccountType type = fromCode(accountType);
        return type == null ? STAFF.code : type.code;
    }

    public static boolean isStaff(String accountType) {
        return STAFF.matches(normalize(accountType));
    }

    public static boolean isDriver(String accountType) {
        return DRIVER.matches(accountType);
    }
}
