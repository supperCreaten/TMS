package com.tms.system.order.domain.vo;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * 接单 / 取消接单结果
 */
@Data
public class TmsOrderTakeResultVo {
    /** 成功处理的订单编号 */
    private List<String> successOrderNos = new ArrayList<>();

    /** 已被接单（本次跳过）的订单编号 */
    private List<String> alreadyAcceptedOrderNos = new ArrayList<>();

    /** 其它不可处理原因的订单编号（如不存在、状态不符） */
    private List<String> skippedOrderNos = new ArrayList<>();

    /** 汇总提示文案（供前端直接展示） */
    private String message;
}
