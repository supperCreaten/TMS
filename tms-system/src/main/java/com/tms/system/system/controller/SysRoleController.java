package com.tms.system.system.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Operation;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.StringUtils;
import com.tms.common.core.service.ITokenService;
import com.tms.system.system.domain.dto.SysRoleMenuReq;
import com.tms.system.system.domain.dto.SysRoleQuery;
import com.tms.system.system.domain.dto.SysRoleSaveReq;
import com.tms.system.system.domain.dto.SysRoleStatusReq;
import com.tms.system.system.domain.dto.SysRoleUserReq;
import com.tms.system.system.domain.dto.SysUserQuery;
import com.tms.system.system.domain.vo.SysRoleVo;
import com.tms.system.system.domain.vo.SysUserPageVo;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.SysPermissionService;
import jakarta.validation.groups.Default;
import com.tms.system.system.service.ISysMenuService;
import com.tms.system.system.service.ISysRoleService;
import com.tms.system.system.service.ISysUserService;

/**
 * 角色管理（对齐 server /api/role，无重复接口）
 *
 * @author tms
 */
@RestController
@Tag(name = "角色管理")
@RequestMapping("/role")
public class SysRoleController extends BaseController
{
    @Autowired
    private ISysRoleService roleService;

    @Autowired
    private ISysMenuService menuService;

    @Autowired
    private ISysUserService userService;

    @Autowired
    private ITokenService tokenService;

    @Autowired
    private SysPermissionService permissionService;

    /**
     * 根据条件分页查询角色数据
     *
     * @param query 角色查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasAnyPermi('system:role:list,system:user:add,system:user:edit,system:user:authRole')")
    @Operation(summary = "角色分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) SysRoleQuery query)
    {
        startPage();
        List<SysRoleVo> list = roleService.selectRoleVoList(query);
        return getDataTable(list);
    }

    /**
     * 新增角色
     *
     * @param role 角色保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:add')")
    @Log(title = "角色管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增角色")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody SysRoleSaveReq role)
    {
        if (!roleService.checkRoleNameUnique(role))
        {
            return error("角色名称已存在");
        }
        if (!roleService.checkRoleKeyUnique(role))
        {
            return error("权限字符已存在");
        }
        if (!roleService.checkRoleCodeUnique(role))
        {
            return error("角色编码已存在");
        }
        return toAjax(roleService.insertRole(role));
    }

    /**
     * 编辑角色
     *
     * @param role 角色保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:edit')")
    @Log(title = "角色管理", businessType = BusinessType.UPDATE, bizId = "#role.roleId")
    @Operation(summary = "编辑角色")
    @PostMapping("/update")
    public AjaxResult update(@Validated({ SysRoleSaveReq.Update.class, Default.class }) @RequestBody SysRoleSaveReq role)
    {
        if (!roleService.checkRoleNameUnique(role))
        {
            return error("角色名称已存在");
        }
        if (!roleService.checkRoleKeyUnique(role))
        {
            return error("权限字符已存在");
        }
        if (!roleService.checkRoleCodeUnique(role))
        {
            return error("角色编码已存在");
        }
        if (roleService.updateRole(role) > 0)
        {
            refreshLoginUserCache();
            return success();
        }
        return error("修改角色失败");
    }

    /**
     * 根据角色编号查询角色详情
     *
     * @param roleId 角色编号
     * @return 角色详情信息
     */
    @PreAuthorize("@ss.hasPermi('system:role:detail')")
    @Operation(summary = "角色详情")
    @GetMapping("/detail")
    public AjaxResult detail(@RequestParam Long roleId)
    {
        return success(roleService.selectRoleVoById(roleId));
    }

    /**
     * 更新角色状态
     *
     * @param role 角色状态信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:edit')")
    @Log(title = "角色管理", businessType = BusinessType.UPDATE, bizId = "#role.roleId")
    @Operation(summary = "更新角色状态")
    @PostMapping("/updateStatus")
    public AjaxResult updateStatus(@Validated @RequestBody SysRoleStatusReq role)
    {
        return toAjax(roleService.updateRoleStatus(role));
    }

    /**
     * 查询角色授权菜单树：无权限模块不展示；有任一子权限则展示该菜单下全部按钮/页面/菜单
     *
     * @param roleId 角色编号（可选，用于回显已选菜单）
     * @return 菜单树数据
     */
    @PreAuthorize("@ss.hasAnyPermi('system:role:add,system:role:edit')")
    @Operation(summary = "角色授权菜单树")
    @GetMapping("/menuTree")
    public AjaxResult menuTree(@RequestParam(required = false) Long roleId)
    {
        return success(menuService.selectRoleGrantMenuTree(getUserId(), roleId));
    }

    /**
     * 查询角色已分配的菜单及授权菜单树
     *
     * @param roleId 角色编号
     * @return 已选菜单编号与菜单树数据
     */
    @PreAuthorize("@ss.hasPermi('system:role:edit')")
    @Operation(summary = "查询角色菜单")
    @GetMapping("/roleToMenu")
    public AjaxResult roleToMenu(@RequestParam Long roleId)
    {
        java.util.Map<String, Object> data = new java.util.HashMap<>();
        data.put("checkedKeys", menuService.selectMenuListByRoleId(roleId));
        data.put("menus", menuService.selectRoleGrantMenuTree(getUserId(), roleId));
        return success(data);
    }

    /**
     * 保存角色与菜单的授权关系
     *
     * @param role 角色菜单授权信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:edit')")
    @Log(title = "角色管理", businessType = BusinessType.GRANT, bizId = "#role.roleId")
    @Operation(summary = "保存角色菜单")
    @PostMapping("/saveMenuToRole")
    public AjaxResult saveMenuToRole(@Validated @RequestBody SysRoleMenuReq role)
    {
        return toAjax(roleService.saveRoleMenu(role));
    }

    /**
     * 分页查询角色已分配的用户列表
     *
     * @param roleId 角色编号
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('system:role:authUser')")
    @Operation(summary = "查询角色用户")
    @GetMapping("/roleToUser")
    public AjaxResult roleToUser(@RequestParam Long roleId)
    {
        startPage();
        SysUserQuery query = new SysUserQuery();
        query.setRoleId(roleId);
        List<SysUserPageVo> list = userService.selectAllocatedList(query);
        return getDataTable(list);
    }

    /**
     * 为角色批量授权用户
     *
     * @param req 角色与用户关联信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:authUser')")
    @Log(title = "角色管理", businessType = BusinessType.GRANT, bizId = "#body['roleId']")
    @Operation(summary = "保存角色用户")
    @PostMapping("/saveUserToRole")
    public AjaxResult saveUserToRole(@Validated @RequestBody SysRoleUserReq req)
    {
        return toAjax(roleService.insertAuthUsers(req.getRoleId(), req.toUserIdArray()));
    }

    /**
     * 取消角色与用户的授权关系
     *
     * @param req 角色与用户关联信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:authUser')")
    @Log(title = "角色管理", businessType = BusinessType.GRANT, bizId = "#body['roleId']")
    @Operation(summary = "取消角色用户")
    @PostMapping("/cancelUserToRole")
    public AjaxResult cancelUserToRole(@Validated @RequestBody SysRoleUserReq req)
    {
        return toAjax(roleService.deleteAuthUsers(req.getRoleId(), req.toUserIdArray()));
    }

    /**
     * 根据角色编号删除角色
     *
     * @param roleId 角色编号
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:role:delete')")
    @Log(title = "角色管理", businessType = BusinessType.DELETE, bizId = "#roleId")
    @Operation(summary = "删除角色")
    @GetMapping("/delete")
    public AjaxResult delete(@RequestParam Long roleId)
    {
        return toAjax(roleService.deleteRoleByIds(new Long[] { roleId }));
    }

    private void refreshLoginUserCache()
    {
        LoginUser loginUser = getLoginUser();
        if (StringUtils.isNotNull(loginUser.getUser()) && !loginUser.getUser().isAdmin())
        {
            SysUserVo user = userService.selectUserByUserName(loginUser.getUser().getUserName());
            loginUser.setUser(user);
            loginUser.setPermissions(permissionService.getMenuPermission(user));
            tokenService.setLoginUser(loginUser);
        }
    }

}