package com.tms.system.order.domain.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 发布社会抢单
 */
@Data
public class TmsOrderPublishGrabReq {
    @NotNull(message = "订单ID不能为空")
    private Long orderId;

    @NotNull(message = "装货时间不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date loadTime;

    @NotNull(message = "司机报价不能为空")
    @Positive(message = "司机报价必须大于0")
    private BigDecimal quoteAmount;

    /** 结算方式：arrival / receipt / other */
    private String settleType;

    /** 给司机备注 */
    private String driverRemark;

    @Valid
    @NotEmpty(message = "货物明细不能为空")
    private List<TmsOrderCargoSaveReq> cargoList;
}
