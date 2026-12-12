package com.tms.framework.web.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import com.tms.common.constant.Constants;
import com.tms.common.exception.ServiceException;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.common.core.domain.model.RegisterBody;
import com.tms.common.core.service.ISysRegisterService;
import com.tms.common.utils.MessageUtils;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.framework.manager.AsyncManager;
import com.tms.framework.manager.factory.AsyncFactory;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.mapper.TmsDriverMapper;
import com.tms.system.resource.service.ITmsDriverService;
import com.tms.system.system.service.ISysUserService;

/**
 * App/公开注册：
 * 1) 写 sys_user（登录账号）
 * 2) 社会司机：新建 tms_driver（carrier 为空）并绑定 user_id
 * 3) 公司司机：按手机号 + 物流公司名称匹配已有档案并绑定 user_id
 */
@Component
public class SysRegisterService implements ISysRegisterService
{
    private static final String DRIVER_TYPE_SOCIAL = "social";
    private static final String DRIVER_TYPE_COMPANY = "company";

    @Autowired
    private ISysUserService userService;

    @Autowired
    private ITmsDriverService driverService;

    @Autowired
    private TmsDriverMapper driverMapper;

    /**
     * 注册
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String register(RegisterBody registerBody)
    {
        String username = registerBody.getUsername();
        String phone = registerBody.getPhone();
        String idCard = StringUtils.trim(registerBody.getIdCard());
        String driverType = registerBody.getDriverType();
        String companyName = StringUtils.trim(registerBody.getCompanyName());

        SysUserVo sysUser = new SysUserVo();
        sysUser.setUserName(username);
        if (!userService.checkUserNameUnique(sysUser))
        {
            return "保存用户'" + username + "'失败，注册账号已存在";
        }

        TmsDriverVo companyDriver = null;
        if (DRIVER_TYPE_SOCIAL.equals(driverType))
        {
            TmsDriverVo existed = driverMapper.selectDriverByPhone(phone);
            if (existed != null)
            {
                return "该手机号已存在司机档案，请直接登录或联系管理员";
            }
            TmsDriverVo idCardExisted = driverMapper.checkIdCardUnique(idCard);
            if (idCardExisted != null)
            {
                return "该身份证号已存在司机档案，请直接登录或联系管理员";
            }
        }
        else if (DRIVER_TYPE_COMPANY.equals(driverType))
        {
            if (StringUtils.isEmpty(companyName))
            {
                return "请填写物流公司名称";
            }
            // 1) 先校验司机管理中是否已有该手机号档案
            TmsDriverVo byPhone = driverMapper.selectDriverByPhone(phone);
            if (byPhone == null)
            {
                return "司机管理中未找到该手机号，请联系物流公司管理员先在后台录入司机";
            }
            // 2) 必须是挂靠承运商的公司司机
            if (byPhone.getCarrierId() == null)
            {
                return "该手机号对应的是社会司机档案，不能按公司司机开通";
            }
            // 3) 手机号 + 公司名称双重匹配
            companyDriver = driverMapper.selectCompanyDriverByPhoneAndCompany(phone, companyName);
            if (companyDriver == null)
            {
                return "司机管理中存在该手机号，但物流公司名称不匹配，请核对后重试";
            }
            // 4) 尚未绑定登录账号
            if (companyDriver.getUserId() != null)
            {
                return "该司机档案已绑定账号，请直接登录";
            }
            // 5) 身份证号需与档案一致（档案有值时）
            if (StringUtils.isNotEmpty(companyDriver.getIdCardNo())
                    && !companyDriver.getIdCardNo().equalsIgnoreCase(idCard))
            {
                return "身份证号与司机管理档案不一致，请核对后重试";
            }
        }
        else
        {
            return "注册身份不正确";
        }

        sysUser.setAccount(username);
        sysUser.setUserName(username);
        sysUser.setPhone(phone);
        sysUser.setIdCard(idCard);
        sysUser.setEmail(StringUtils.isNotEmpty(registerBody.getEmail()) ? registerBody.getEmail().trim() : null);
        sysUser.setSex(registerBody.getSex());
        sysUser.setAge(18);
        sysUser.setAddress("");
        sysUser.setUserCode("");
        sysUser.setPassword(SecurityUtils.encryptPassword(registerBody.getPassword()));

        if (!userService.registerUser(sysUser) || sysUser.getUserId() == null)
        {
            return "注册失败,请联系系统管理人员";
        }

        String bindMsg = DRIVER_TYPE_SOCIAL.equals(driverType)
                ? createSocialDriver(sysUser, registerBody)
                : bindCompanyDriver(sysUser, companyDriver);
        if (StringUtils.isNotEmpty(bindMsg))
        {
            throw new ServiceException(bindMsg);
        }

        AsyncManager.me().execute(AsyncFactory.recordLogininfor(
                username, Constants.REGISTER, MessageUtils.message("user.register.success"), "app"));
        return "";
    }

    private String createSocialDriver(SysUserVo sysUser, RegisterBody body)
    {
        TmsDriverSaveReq req = new TmsDriverSaveReq();
        req.setUserId(sysUser.getUserId());
        req.setDriverType(DRIVER_TYPE_SOCIAL);
        req.setDriverName(sysUser.getAccount());
        req.setIdCardNo(StringUtils.trim(body.getIdCard()));
        req.setPhone(body.getPhone());
        req.setGender("女".equals(body.getSex()) ? "1" : "0");
        req.setEmergencyContact(sysUser.getAccount());
        req.setEmergencyPhone(body.getPhone());
        req.setStatus("0");
        req.setCertStatus("none");
        req.setRemark("App社会司机注册");
        req.setCreateBy(sysUser.getAccount());
        req.setUpdateBy(sysUser.getAccount());
        return driverService.insertDriver(req) > 0 ? "" : "创建司机档案失败";
    }

    private String bindCompanyDriver(SysUserVo sysUser, TmsDriverVo companyDriver)
    {
        if (companyDriver == null || companyDriver.getCarrierId() == null)
        {
            return "未找到公司司机档案，请联系物流公司管理员先在后台录入";
        }
        if (companyDriver.getUserId() != null)
        {
            return "该司机档案已绑定账号，请直接登录";
        }
        TmsDriverSaveReq req = new TmsDriverSaveReq();
        req.setDriverId(companyDriver.getDriverId());
        req.setUserId(sysUser.getUserId());
        req.setDriverType(DRIVER_TYPE_COMPANY);
        req.setUpdateBy(sysUser.getAccount());
        req.setDriverName(companyDriver.getDriverName());
        req.setIdCardNo(companyDriver.getIdCardNo());
        req.setGender(companyDriver.getGender());
        req.setPhone(companyDriver.getPhone());
        req.setLicenseType(companyDriver.getLicenseType());
        req.setDrivingYears(companyDriver.getDrivingYears());
        req.setEmergencyContact(companyDriver.getEmergencyContact());
        req.setEmergencyPhone(companyDriver.getEmergencyPhone());
        req.setCarrierId(companyDriver.getCarrierId());
        req.setCompanyId(companyDriver.getCompanyId());
        req.setCompanyName(companyDriver.getCompanyName());
        req.setAddress(companyDriver.getAddress());
        req.setIdCardFrontUrl(companyDriver.getIdCardFrontUrl());
        req.setIdCardBackUrl(companyDriver.getIdCardBackUrl());
        req.setLicenseFrontUrl(companyDriver.getLicenseFrontUrl());
        req.setLicenseBackUrl(companyDriver.getLicenseBackUrl());
        req.setStatus(companyDriver.getStatus());
        req.setCertStatus("approved");
        req.setCertAuditBy(sysUser.getAccount());
        req.setCertAuditTime(new java.util.Date());
        req.setRemark(companyDriver.getRemark());
        return driverService.updateDriver(req) > 0 ? "" : "绑定公司司机档案失败";
    }
}
