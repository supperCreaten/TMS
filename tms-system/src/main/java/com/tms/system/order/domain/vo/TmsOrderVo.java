package com.tms.system.order.domain.vo;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.tms.common.core.domain.BaseEntity;
import com.tms.system.order.domain.convert.RegionCodes;
import com.tms.system.order.domain.enums.OrderStatus;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

/**
 * 订单列表 / 详情返回
 * <p>下单时间取 createTime。</p>
 * <p>始发地/目的地库内为省市区三字段；JSON 对外仍返回 {@code origin}/{@code destination} 编码数组，供 AreaCascader 回显。</p>
 */
@Data
public class TmsOrderVo extends BaseEntity {
    /**
     * 订单ID
     */
    private Long orderId;

    /**
     * 订单编号
     */
    private String orderNo;

    /**
     * 关联运单号
     */
    private String waybillNo;

    /**
     * 客户ID
     */
    private Long customerId;

    /**
     * 客户名称
     */
    private String customerName;

    /**
     * 承运商ID
     */
    private Long carrierId;

    /**
     * 承运商名称（关联 tms_carrier）
     */
    private String carrierName;

    /**
     * 接单时间
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date takeOrderTime;

    /**
     * 下单时间
     */
    private String orderTime;

    /**
     * 订单状态
     */
    private String orderStatus;

    /**
     * 订单状态中文
     */
    private String orderStatusText;

    /**
     * 订单来源（字典编码）
     */
    private String orderSource;

    /**
     * 订单来源中文（关联 sys_dict_data）
     */
    private String orderSourceText;

    /**
     * 运输类型/订单类型（字典编码）
     */
    private String transportType;

    /**
     * 运输类型中文（关联 sys_dict_data）
     */
    private String transportTypeText;

    /**
     * 货物类型摘要（不入库；查询时取明细首行 cargo_type）
     */
    private String cargoType;

    /** 货物名称摘要（首条货物名，列表展示用） */
    private String cargoName;

    /** 需求车型摘要（列表展示，取自货物首行） */
    private String reqVehicleType;

    /** 需求车长摘要（列表展示，取自货物首行） */
    private String reqVehicleLength;

    /** 货物条数（列表摘要） */
    private Integer cargoCount;

    /**
     * 发货人
     */
    private String senderName;

    /**
     * 发货联系电话
     */
    private String senderPhone;

    /**
     * 始发地-省编码
     */
    @JsonIgnore
    private String originProvince;

    /**
     * 始发地-市编码
     */
    @JsonIgnore
    private String originCity;

    /**
     * 始发地-区县编码
     */
    @JsonIgnore
    private String originDistrict;

    /**
     * 始发地-省名称
     */
    @JsonIgnore
    private String originProvinceText;

    /**
     * 始发地-市名称
     */
    @JsonIgnore
    private String originCityText;

    /**
     * 始发地-区县名称
     */
    @JsonIgnore
    private String originDistrictText;

    /**
     * 发货地址
     */
    private String senderAddress;

    /**
     * 收货人
     */
    private String receiverName;

    /**
     * 收货联系电话
     */
    private String receiverPhone;

    /**
     * 目的地-省编码
     */
    @JsonIgnore
    private String destinationProvince;

    /**
     * 目的地-市编码
     */
    @JsonIgnore
    private String destinationCity;

    /**
     * 目的地-区县编码
     */
    @JsonIgnore
    private String destinationDistrict;

    /**
     * 目的地-省名称
     */
    @JsonIgnore
    private String destinationProvinceText;

    /**
     * 目的地-市名称
     */
    @JsonIgnore
    private String destinationCityText;

    /**
     * 目的地-区县名称
     */
    @JsonIgnore
    private String destinationDistrictText;

    /**
     * 收货地址
     */
    private String receiverAddress;

    /**
     * 期望送达时间
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date expectArriveTime;

    /**
     * 客户报价
     */
    private BigDecimal customerQuote;

    /**
     * 预计运输里程（公里）
     */
    private BigDecimal estimatedMileage;

    /** 调度方式(0指派 1社会抢单) */
    private String schedulingMethod;

    /** 要求装货时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date loadTime;

    /** 司机报价(元/趟) */
    private BigDecimal grabQuote;

    /** 结算方式 */
    private String grabSettleType;

    /** 给司机备注 */
    private String driverRemark;

    /** 发布抢单时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date grabPublishTime;

    /**
     * 货物总数量（服务端由明细汇总）
     */
    private BigDecimal totalQuantity;

    /**
     * 总重量kg（服务端由明细汇总）
     */
    private BigDecimal totalWeight;

    /**
     * 创建者
     */
    private String createBy;

    /**
     * 创建时间（同时作为下单时间展示）
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    /**
     * 订单备注
     */
    private String remark;

    /**
     * 货物明细（详情时返回）
     */
    private List<TmsOrderCargoVo> cargoList;

    /**
     * 前端 AreaCascader 回显（编码）
     */
    @JsonProperty("origin")
    public List<String> getOrigin() {
        return RegionCodes.toList(originProvince, originCity, originDistrict);
    }

    /**
     * 列表/详情展示用中文名
     */
    @JsonProperty("originText")
    public List<String> getOriginText() {
        return RegionCodes.toList(originProvinceText, originCityText, originDistrictText);
    }

    /**
     * 前端 AreaCascader 回显（编码）
     */
    @JsonProperty("destination")
    public List<String> getDestination() {
        return RegionCodes.toList(destinationProvince, destinationCity, destinationDistrict);
    }

    /**
     * 列表/详情展示用中文名
     */
    @JsonProperty("destinationText")
    public List<String> getDestinationText() {
        return RegionCodes.toList(destinationProvinceText, destinationCityText, destinationDistrictText);
    }

    /**
     * 设置订单状态并同步中文文案
     */
    public void setOrderStatus(String orderStatus) {
        this.orderStatus = orderStatus;
        this.orderStatusText = OrderStatus.getInfoByCode(orderStatus);
    }

    /**
     * 订单状态中文（优先缓存值）
     */
    public String getOrderStatusText() {
        if (orderStatusText != null && !orderStatusText.isEmpty()) {
            return orderStatusText;
        }
        return OrderStatus.getInfoByCode(orderStatus);
    }
}
