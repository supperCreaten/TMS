package com.tms.system.resource.domain.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tms.common.core.domain.BaseEntity;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 司机新增/修改
 * <p>审计字段继承自 BaseEntity，由 MyBatis 拦截器自动填充。</p>
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TmsDriverSaveReq extends BaseEntity {
    private static final long serialVersionUID = 1L;

    /** 司机ID */
    private Long driverId;

    /** 绑定系统用户ID */
    private Long userId;

    /** 司机类型（social社会 / company公司自有） */
    private String driverType;

    /** 司机编号（服务端生成） */
    @JsonIgnore
    private String driverNo;

    @NotBlank(message = "司机姓名不能为空")
    /** 司机姓名 */
    private String driverName;

    @NotBlank(message = "身份证号不能为空")
    /** 身份证号 */
    private String idCardNo;

    @NotBlank(message = "性别不能为空")
    /** 性别（0男 1女） */
    private String gender;

    /** 年龄 */
    private Integer age;

    @NotBlank(message = "手机号码不能为空")
    /** 手机号码 */
    private String phone;

    @NotBlank(message = "驾照类型不能为空")
    /** 驾照类型 */
    private String licenseType;

    /** 驾龄（年） */
    private Integer drivingYears;

    @NotBlank(message = "紧急联系人不能为空")
    /** 紧急联系人 */
    private String emergencyContact;

    @NotBlank(message = "联系人电话不能为空")
    /** 联系人电话 */
    private String emergencyPhone;

    /** 所属承运商ID */
    private Long carrierId;

    /** 所属公司ID（承运商场景下与 carrierId 一致） */
    private Long companyId;

    /** 所属公司名称 */
    private String companyName;

    /** 家庭地址 */
    private String address;

    /** 身份证正面 */
    private String idCardFrontUrl;
    /** 身份证反面 */
    private String idCardBackUrl;
    /** 驾驶证主页 */
    private String licenseFrontUrl;
    /** 驾驶证副页 */
    private String licenseBackUrl;

    /** 资质认证状态 none/pending/approved/rejected */
    private String certStatus;

    /** 认证驳回原因 */
    private String certRejectReason;

    /** 认证提交时间 */
    private java.util.Date certSubmitTime;

    /** 认证审核时间 */
    private java.util.Date certAuditTime;

    /** 认证审核人 */
    private String certAuditBy;

    /** 状态（0空闲 1请假 2休息 3出车 4停用） */
    private String status;
}
