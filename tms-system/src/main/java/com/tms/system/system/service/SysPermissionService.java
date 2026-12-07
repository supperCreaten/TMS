package com.tms.system.system.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.util.CollectionUtils;
import com.tms.common.constant.Constants;
import com.tms.common.constant.UserConstants;
import com.tms.system.system.domain.vo.SysRoleVo;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.common.utils.StringUtils;

/**
 * 用户权限处理
 *
 * @author tms
 */
@Component
public class SysPermissionService {
    @Autowired
    private ISysRoleService roleService;

    @Autowired
    private ISysMenuService menuService;

    /**
     * 获取用户角色权限标识集合
     *
     * @param user 用户信息
     * @return 角色权限标识集合
     */
    public Set<String> getRolePermission(SysUserVo user) {
        Set<String> roles = new HashSet<String>();
        if (user.isAdmin()) {
            roles.add(Constants.SUPER_ADMIN);
        } else {
            roles.addAll(roleService.selectRolePermissionByUserId(user.getUserId()));
        }
        return roles;
    }

    /**
     * 获取用户菜单权限标识集合
     *
     * @param user 用户信息
     * @return 菜单权限标识集合
     */
    public Set<String> getMenuPermission(SysUserVo user) {
        Set<String> perms = new HashSet<String>();
        if (menuService.grantsAllMenus(user.getUserId())) {
            // 平台内部管理员返回全部菜单权限。客户、承运商的 admin 走下面的角色菜单。
            perms.addAll(menuService.selectMenuPerms());
        } else {
            List<SysRoleVo> roles = user.getRoles();
            if (!CollectionUtils.isEmpty(roles)) {
                for (SysRoleVo role : roles) {
                    if (StringUtils.equals(role.getStatus(), UserConstants.ROLE_NORMAL)) {
                        Set<String> rolePerms = menuService.selectMenuPermsByRoleId(role.getRoleId());
                        role.setPermissions(rolePerms);
                        perms.addAll(rolePerms);
                    }
                }
            } else {
                perms.addAll(menuService.selectMenuPermsByUserId(user.getUserId()));
            }
        }
        return perms;
    }
}

