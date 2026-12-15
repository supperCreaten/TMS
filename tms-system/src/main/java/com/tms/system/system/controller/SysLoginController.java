package com.tms.system.system.controller;

import com.tms.common.config.TmsConfig;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.core.domain.model.LoginBody;
import com.tms.common.core.domain.model.RegisterBody;
import com.tms.common.core.service.ISysLoginService;
import com.tms.common.core.service.ISysRegisterService;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.bean.BeanValidators;
import com.tms.common.utils.sign.AesUtils;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.service.ITmsDriverService;
import com.tms.system.system.domain.vo.SysRoleVo;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.domain.vo.UserInfoVo;
import com.tms.system.system.service.ISysUserService;
import com.tms.system.system.service.SysPermissionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Set;
import java.util.stream.Collectors;

/**
 * 登录认证（对齐 server /login、/refreshToken、/userInfo、/authRoutes）
 *
 * @author tms
 */
@RestController
@Tag(name = "登录认证")
public class SysLoginController {
    @Autowired
    private ISysLoginService loginService;

    @Autowired
    private ISysUserService userService;

    @Autowired
    private SysPermissionService permissionService;

    @Autowired
    private ISysRegisterService registerService;

    @Autowired
    private Validator validator;

    @Autowired
    private ITmsDriverService driverService;

    /**
     * 用户登录（账号与密码为 AES 密文）
     *
     * @param loginBody 登录请求体
     * @param response  HTTP 响应（用于写入刷新令牌 Cookie 等）
     * @return 操作结果，data 为访问令牌
     */
    @Operation(summary = "用户登录")
    @PostMapping("/login")
    public AjaxResult login(@RequestBody LoginBody loginBody, HttpServletResponse response) {
        boolean isApp = "app".equals(loginBody.getClientType());
        String password = AesUtils.decrypt(loginBody.getPassword());
        String account = null;
        String phone = null;
        if (isApp) {
            if (StringUtils.isEmpty(loginBody.getPhone())) {
                return AjaxResult.error("手机号不能为空");
            }
            phone = AesUtils.decrypt(loginBody.getPhone());
        } else {
            if (StringUtils.isEmpty(loginBody.getAccount())) {
                return AjaxResult.error("账号不能为空");
            }
            account = AesUtils.decrypt(loginBody.getAccount());
        }
        String token = loginService.login(account, phone, password, isApp ? "app" : "web", response);
        // token 是 String，必须走 success(msg, data)，否则会命中 success(String msg) 把 JWT 写进 msg
        return AjaxResult.success("操作成功", token);
    }

    /**
     * 用户注册（账号与密码为 AES 密文，与登录一致）
     *
     * @param registerBody 注册请求体
     * @return 操作结果
     */
    @Operation(summary = "用户注册")
    @PostMapping("/register")
    public AjaxResult register(@RequestBody RegisterBody registerBody) {
        if (!TmsConfig.isRegisterUser()) {
            return AjaxResult.error("当前系统没有开启注册功能");
        }
        // 先解密密码，再走注解校验（密文长度不符合密码规则）
        registerBody.setPassword(AesUtils.decrypt(registerBody.getPassword()));
        if (StringUtils.isEmpty(registerBody.getEmail())) {
            registerBody.setEmail(null);
        }
        BeanValidators.validateWithException(validator, registerBody);
        String msg = registerService.register(registerBody);
        return StringUtils.isEmpty(msg) ? AjaxResult.success("注册成功") : AjaxResult.error(msg);
    }


    /**
     * 获取当前登录用户信息（permissions、roles、user）
     *
     * @return 当前用户权限、角色及用户信息
     */
    @Operation(summary = "当前登录用户信息")
    @GetMapping("/userInfo")
    public AjaxResult userInfo() {
        SysUserVo user = userService.selectUserById(SecurityUtils.getUserId());
        if (user == null) {
            return AjaxResult.error("用户不存在");
        }
        // 扁平化角色：取首个 roleId，roleName 逗号拼接（个人中心等仍依赖）
        if (user.getRoles() != null && !user.getRoles().isEmpty()) {
            user.setRoleId(user.getRoles().get(0).getRoleId());
            user.setRoleName(user.getRoles().stream()
                    .map(SysRoleVo::getRoleName)
                    .filter(StringUtils::isNotEmpty)
                    .collect(Collectors.joining(",")));
        }
        Set<String> roles = permissionService.getRolePermission(user);
        Set<String> permissions = permissionService.getMenuPermission(user);

        // 司机端：补齐档案类型与公司名，供 App 按自有/社会分流
        TmsDriverVo driver = driverService.resolveCurrentDriver();
        if (driver != null) {
            user.setDriverType(driver.getDriverType());
            if (StringUtils.isNotEmpty(driver.getCompanyName())) {
                user.setCompanyName(driver.getCompanyName());
            }
        }

        UserInfoVo info = new UserInfoVo();
        info.setPermissions(permissions);
        info.setRoles(roles);
        info.setUser(user);
        return AjaxResult.success(info);
    }

}