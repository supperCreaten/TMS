package com.tms.system.contract.pdf;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * 金额转中文大写（人民币）。
 */
public final class ChineseAmountUtil {
    private static final String[] CN_NUM = { "零", "壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖" };
    private static final String[] CN_UNIT = { "", "拾", "佰", "仟" };
    private static final String[] CN_SECTION = { "", "万", "亿" };

    private ChineseAmountUtil() {
    }

    /**
     * 将金额转为中文大写。
     *
     * @param amount 金额（元），可为 null / 负数
     * @return 如「壹佰贰拾叁元肆角伍分」；null 或 0 返回「零元整」
     */
    public static String toChinese(BigDecimal amount) {
        if (amount == null) {
            return "零元整";
        }
        BigDecimal value = amount.setScale(2, RoundingMode.HALF_UP);
        if (value.compareTo(BigDecimal.ZERO) == 0) {
            return "零元整";
        }
        boolean negative = value.signum() < 0;
        value = value.abs();
        long yuan = value.longValue();
        // 角分只算一次小数部分，避免重复 movePointRight
        int cents = value.remainder(BigDecimal.ONE).movePointRight(2).intValue();
        int jiao = cents / 10;
        int fen = cents % 10;

        StringBuilder sb = new StringBuilder();
        if (negative) {
            sb.append("负");
        }
        if (yuan == 0) {
            sb.append("零元");
        } else {
            sb.append(convertInteger(yuan)).append("元");
        }
        if (jiao == 0 && fen == 0) {
            sb.append("整");
        } else {
            if (jiao > 0) {
                sb.append(CN_NUM[jiao]).append("角");
            } else if (fen > 0) {
                sb.append("零");
            }
            if (fen > 0) {
                sb.append(CN_NUM[fen]).append("分");
            }
        }
        return sb.toString();
    }

    /**
     * 整数部分分段转中文（万/亿）。
     *
     * @param number 非负整数（元）
     * @return 中文数字串（不含「元」）
     */
    private static String convertInteger(long number) {
        if (number == 0) {
            return CN_NUM[0];
        }
        StringBuilder result = new StringBuilder();
        int sectionIndex = 0;
        boolean needZero = false;
        while (number > 0) {
            int section = (int) (number % 10000);
            if (needZero) {
                result.insert(0, CN_NUM[0]);
            }
            String sectionChinese = convertSection(section);
            if (section != 0) {
                sectionChinese = sectionChinese + CN_SECTION[sectionIndex];
            }
            result.insert(0, sectionChinese);
            needZero = section < 1000 && section > 0;
            number = number / 10000;
            sectionIndex++;
        }
        return result.toString();
    }

    /**
     * 四位一段转中文。
     *
     * @param section 0–9999
     * @return 段内中文
     */
    private static String convertSection(int section) {
        StringBuilder sb = new StringBuilder();
        int unitIndex = 0;
        boolean zero = true;
        while (section > 0) {
            int v = section % 10;
            if (v == 0) {
                if (!zero) {
                    zero = true;
                    sb.insert(0, CN_NUM[0]);
                }
            } else {
                zero = false;
                sb.insert(0, CN_NUM[v] + CN_UNIT[unitIndex]);
            }
            unitIndex++;
            section = section / 10;
        }
        return sb.toString();
    }
}
