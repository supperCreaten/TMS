package com.tms.framework.web.service;

import com.tms.common.constant.Constants;
import com.tms.common.core.domain.model.RegisterBody;
import com.tms.common.core.service.ISysRegisterService;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.MessageUtils;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.framework.manager.AsyncManager;
import com.tms.framework.manager.factory.AsyncFactory;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.mapper.TmsDriverMapper;
import com.tms.system.resource.service.ITmsDriverService;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.ISysUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * App/公开注册：仅开放社会司机，登录账号固定用手机号。
 */
@Component
public class SysRegisterService implements ISysRegisterService {
    private static final String DRIVER_TYPE_SOCIAL = "social";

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
    public String register(RegisterBody registerBody) {
        String phone = registerBody.getPhone();
        String idCard = StringUtils.trim(registerBody.getIdCard());
        String username = phone;

        SysUserVo sysUser = new SysUserVo();
        sysUser.setUserName(username);
        if (!userService.checkUserNameUnique(sysUser)) {
            return "保存用户'" + username + "'失败，注册账号已存在";
        }

        TmsDriverVo existed = driverMapper.selectDriverByPhone(phone);
        if (existed != null) {
            return "该手机号已存在司机档案，请直接登录或联系管理员";
        }
        TmsDriverVo idCardExisted = driverMapper.checkIdCardUnique(idCard);
        if (idCardExisted != null) {
            return "该身份证号已存在司机档案，请直接登录或联系管理员";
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
        sysUser.setAccountType("driver");
        sysUser.setPassword(SecurityUtils.encryptPassword(registerBody.getPassword()));

        if (!userService.registerUser(sysUser) || sysUser.getUserId() == null) {
            return "注册失败,请联系系统管理人员";
        }

        String bindMsg = createSocialDriver(sysUser, registerBody);
        if (StringUtils.isNotEmpty(bindMsg)) {
            throw new ServiceException(bindMsg);
        }

        AsyncManager.me().execute(AsyncFactory.recordLogininfor(
                username, Constants.REGISTER, MessageUtils.message("user.register.success"), "app"));
        return "";
    }

    private String createSocialDriver(SysUserVo sysUser, RegisterBody body) {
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
}
