package com.tms.system.system.service.impl;

import com.tms.common.constant.UserConstants;
import com.tms.system.system.domain.vo.SysRoleVo;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.domain.dto.SysRoleMenuSaveReq;
import com.tms.system.system.domain.dto.SysUserRoleSaveReq;
import com.tms.system.system.domain.dto.SysRoleMenuReq;
import com.tms.system.system.domain.dto.SysRoleQuery;
import com.tms.system.system.domain.dto.SysRoleSaveReq;
import com.tms.system.system.domain.dto.SysRoleStatusReq;
import com.tms.system.system.mapper.SysRoleMapper;
import com.tms.system.system.mapper.SysRoleMenuMapper;
import com.tms.system.system.mapper.SysUserRoleMapper;
import com.tms.system.system.domain.enums.OrgType;
import com.tms.system.system.service.ISysRoleService;
import com.tms.system.system.service.OrgAccessService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * 角色 业务层处理
 *
 * @author tms
 */
@Service
public class SysRoleServiceImpl implements ISysRoleService {
    @Autowired
    private SysRoleMapper roleMapper;

    @Autowired
    private SysRoleMenuMapper roleMenuMapper;

    @Autowired
    private SysUserRoleMapper userRoleMapper;

    @Autowired
    private OrgAccessService orgAccessService;

    /**
     * 根据条件分页查询角色数据
     *
     * @param query 角色查询条件
     * @return 角色数据集合信息
     */
    @Override
    public List<SysRoleVo> selectRoleList(SysRoleQuery query) {
        if (query == null) {
            query = new SysRoleQuery();
        }
        orgAccessService.applyQuery(query);
        return roleMapper.selectRoleList(query);
    }

    /**
     * 角色分页列表
     *
     * @param query 角色查询条件
     * @return 角色列表
     */
    @Override
    public List<SysRoleVo> selectRoleVoList(SysRoleQuery query) {
        return selectRoleList(query);
    }

    /**
     * 根据用户ID查询角色列表
     *
     * @param userId 用户ID
     * @return 角色列表
     */
    @Override
    public List<SysRoleVo> selectRolesByUserId(Long userId) {
        List<SysRoleVo> userRoles = roleMapper.selectRolePermissionByUserId(userId);
        List<SysRoleVo> roles = selectRoleAll();
        for (SysRoleVo role : roles) {
            for (SysRoleVo userRole : userRoles) {
                if (role.getRoleId().longValue() == userRole.getRoleId().longValue()) {
                    role.setFlag(true);
                    break;
                }
            }
        }
        return roles;
    }

    /**
     * 根据用户ID查询角色权限
     *
     * @param userId 用户ID
     * @return 权限列表
     */
    @Override
    public Set<String> selectRolePermissionByUserId(Long userId) {
        List<SysRoleVo> perms = roleMapper.selectRolePermissionByUserId(userId);
        Set<String> permsSet = new HashSet<>();
        for (SysRoleVo perm : perms) {
            if (StringUtils.isNotNull(perm)) {
                permsSet.addAll(Arrays.asList(perm.getRoleKey().trim().split(",")));
            }
        }
        return permsSet;
    }

    /**
     * 查询所有角色
     *
     * @return 角色列表
     */
    @Override
    public List<SysRoleVo> selectRoleAll() {
        return selectRoleList(new SysRoleQuery());
    }

    /**
     * 根据用户ID获取角色选择框列表
     *
     * @param userId 用户ID
     * @return 选中角色ID列表
     */
    @Override
    public List<Long> selectRoleListByUserId(Long userId) {
        return roleMapper.selectRoleListByUserId(userId);
    }

    /**
     * 通过角色ID查询角色
     *
     * @param roleId 角色ID
     * @return 角色对象信息
     */
    @Override
    public SysRoleVo selectRoleById(Long roleId) {
        return roleMapper.selectRoleById(roleId);
    }

    /**
     * 角色详情
     *
     * @param roleId 角色ID
     * @return 角色详情
     */
    @Override
    public SysRoleVo selectRoleVoById(Long roleId) {
        SysRoleVo role = selectRoleById(roleId);
        if (role != null) {
            orgAccessService.assertRecord(role.getCompanyType(), role.getCompanyId());
        }
        return role;
    }

    /**
     * 校验角色名称是否唯一
     *
     * @param role 角色信息
     * @return 结果
     */
    @Override
    public boolean checkRoleNameUnique(SysRoleVo role) {
        Long roleId = StringUtils.isNull(role.getRoleId()) ? -1L : role.getRoleId();
        SysRoleVo info = roleMapper.checkRoleNameUnique(role.getRoleName(), null, null);
        if (StringUtils.isNotNull(info) && info.getRoleId().longValue() != roleId.longValue()) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验角色名称是否唯一
     *
     * @param role 角色保存参数
     * @return 结果
     */
    @Override
    public boolean checkRoleNameUnique(SysRoleSaveReq role) {
        orgAccessService.prepareRole(role, role.getRoleId() != null);
        Long roleId = StringUtils.isNull(role.getRoleId()) ? -1L : role.getRoleId();
        SysRoleVo info = roleMapper.checkRoleNameUnique(role.getRoleName(), role.getCompanyType(), role.getCompanyId());
        if (StringUtils.isNotNull(info) && info.getRoleId().longValue() != roleId.longValue()) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验权限字符是否唯一
     *
     * @param role 角色信息
     * @return 结果
     */
    @Override
    public boolean checkRoleKeyUnique(SysRoleVo role) {
        Long roleId = StringUtils.isNull(role.getRoleId()) ? -1L : role.getRoleId();
        String roleKey = role.getRoleKey();
        if (StringUtils.isEmpty(roleKey)) {
            return UserConstants.UNIQUE;
        }
        SysRoleVo info = roleMapper.checkRoleKeyUnique(roleKey, null, null);
        if (StringUtils.isNotNull(info) && info.getRoleId().longValue() != roleId.longValue()) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验权限字符是否唯一
     *
     * @param role 角色保存参数
     * @return 结果
     */
    @Override
    public boolean checkRoleKeyUnique(SysRoleSaveReq role) {
        orgAccessService.prepareRole(role, role.getRoleId() != null);
        Long roleId = StringUtils.isNull(role.getRoleId()) ? -1L : role.getRoleId();
        String roleKey = role.getRoleKey();
        if (StringUtils.isEmpty(roleKey)) {
            return UserConstants.UNIQUE;
        }
        SysRoleVo info = roleMapper.checkRoleKeyUnique(roleKey, role.getCompanyType(), role.getCompanyId());
        if (StringUtils.isNotNull(info) && info.getRoleId().longValue() != roleId.longValue()) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验角色编码是否唯一
     *
     * @param role 角色信息
     * @return 结果
     */
    @Override
    public boolean checkRoleCodeUnique(SysRoleVo role) {
        Long roleId = StringUtils.isNull(role.getRoleId()) ? -1L : role.getRoleId();
        String roleCode = role.getRoleCode();
        // 新增未传编码时由 insertRole 自动生成，此处跳过校验
        if (StringUtils.isEmpty(roleCode)) {
            return UserConstants.UNIQUE;
        }
        SysRoleVo info = roleMapper.checkRoleCodeUnique(roleCode);
        if (StringUtils.isNotNull(info) && info.getRoleId().longValue() != roleId.longValue()) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验角色编码是否唯一
     *
     * @param role 角色保存参数
     * @return 结果
     */
    @Override
    public boolean checkRoleCodeUnique(SysRoleSaveReq role) {
        Long roleId = StringUtils.isNull(role.getRoleId()) ? -1L : role.getRoleId();
        String roleCode = role.getRoleCode();
        if (StringUtils.isEmpty(roleCode)) {
            return UserConstants.UNIQUE;
        }
        SysRoleVo info = roleMapper.checkRoleCodeUnique(roleCode);
        if (StringUtils.isNotNull(info) && info.getRoleId().longValue() != roleId.longValue()) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验角色是否允许操作
     *
     * @param role 角色信息
     */
    @Override
    public void checkRoleAllowed(SysRoleVo role) {
        if (StringUtils.isNotNull(role.getRoleId()) && role.isAdmin()) {
            throw new ServiceException("不允许操作超级管理员角色");
        }
    }

    /**
     * 通过角色ID查询角色使用数量
     *
     * @param roleId 角色ID
     * @return 结果
     */
    @Override
    public int countUserRoleByRoleId(Long roleId) {
        return userRoleMapper.countUserRoleByRoleId(roleId);
    }

    /**
     * 新增保存角色信息
     *
     * @param role 角色信息
     * @return 结果
     */
    @Override
    @Transactional
    public int insertRole(SysRoleVo role) {
        return insertRole(toSaveReq(role));
    }

    /**
     * 新增保存角色信息
     */
    @Override
    @Transactional
    public int insertRole(SysRoleSaveReq req) {
        orgAccessService.prepareRole(req, false);
        if (req.getRoleSort() == null) {
            req.setRoleSort(0);
        }
        if (StringUtils.isEmpty(req.getStatus())) {
            req.setStatus(UserConstants.ROLE_NORMAL);
        }
        if (StringUtils.isEmpty(req.getRoleCode())) {
            req.setRoleCode(generateNumericRoleCode());
        }
        if (StringUtils.isEmpty(req.getRoleKey())) {
            throw new ServiceException("权限字符不能为空");
        }
        roleMapper.insertRole(req);
        return insertRoleMenu(req);
    }

    /** 查询结果转成写入参数 */
    private SysRoleSaveReq toSaveReq(SysRoleVo role) {
        SysRoleSaveReq req = new SysRoleSaveReq();
        req.setRoleId(role.getRoleId());
        req.setRoleCode(role.getRoleCode());
        req.setRoleKey(role.getRoleKey());
        req.setRoleName(role.getRoleName());
        req.setRoleSort(role.getRoleSort());
        req.setStatus(role.getStatus());
        req.setMenuIds(role.getMenuIds());
        req.setCompanyType(role.getCompanyType());
        req.setCompanyId(role.getCompanyId());
        req.setRemark(role.getRemark());
        req.setCreateBy(role.getCreateBy());
        req.setUpdateBy(role.getUpdateBy());
        return req;
    }

    /**
     * 生成不重复的数字角色编码：1000xxx（7 位）
     */
    private String generateNumericRoleCode() {
        long seed = Math.floorMod(System.currentTimeMillis(), 100000L);
        for (int i = 0; i < 10000; i++) {
            String code = String.valueOf(1000000L + (seed + i) % 100000L);
            if (roleMapper.checkRoleCodeUnique(code) == null) {
                return code;
            }
        }
        throw new ServiceException("角色编码生成失败，请重试");
    }

    /**
     * 修改保存角色信息
     *
     * @param role 角色信息
     * @return 结果
     */
    @Override
    @Transactional
    public int updateRole(SysRoleVo role) {
        return updateRole(toSaveReq(role));
    }

    /**
     * 修改保存角色信息
     */
    @Override
    @Transactional
    public int updateRole(SysRoleSaveReq req) {
        if (req.getRoleId() != null && SysRoleVo.isAdmin(req.getRoleId())) {
            throw new ServiceException("不允许操作超级管理员角色");
        }
        orgAccessService.prepareRole(req, true);
        roleMapper.updateRole(req);
        roleMenuMapper.deleteRoleMenuByRoleId(req.getRoleId());
        return insertRoleMenu(req);
    }

    /**
     * 保存角色菜单
     */
    @Override
    @Transactional
    public int saveRoleMenu(SysRoleMenuReq req) {
        checkRoleAllowed(new SysRoleVo(req.getRoleId()));
        SysRoleVo existing = selectRoleById(req.getRoleId());
        if (existing == null) {
            throw new ServiceException("角色不存在");
        }
        orgAccessService.assertRecord(existing.getCompanyType(), existing.getCompanyId());
        SysRoleSaveReq role = new SysRoleSaveReq();
        role.setRoleId(req.getRoleId());
        role.setMenuIds(req.getMenuIds());
        roleMapper.updateRole(role);
        roleMenuMapper.deleteRoleMenuByRoleId(role.getRoleId());
        return insertRoleMenu(role);
    }

    /**
     * 修改角色状态
     *
     * @param role 角色信息
     * @return 结果
     */
    @Override
    public int updateRoleStatus(SysRoleVo role) {
        return roleMapper.updateRole(toSaveReq(role));
    }

    /**
     * 修改角色状态
     *
     * @param req 状态参数
     * @return 结果
     */
    @Override
    public int updateRoleStatus(SysRoleStatusReq req) {
        checkRoleAllowed(new SysRoleVo(req.getRoleId()));
        SysRoleVo existing = selectRoleById(req.getRoleId());
        if (existing == null) {
            throw new ServiceException("角色不存在");
        }
        orgAccessService.assertRecord(existing.getCompanyType(), existing.getCompanyId());
        SysRoleSaveReq role = new SysRoleSaveReq();
        role.setRoleId(req.getRoleId());
        role.setStatus(req.getStatus());
        return roleMapper.updateRole(role);
    }

    /**
     * 新增角色菜单信息
     *
     * @param role 角色对象
     */
    public int insertRoleMenu(SysRoleSaveReq role) {
        int rows = 1;
        Long[] menuIds = role.getMenuIds();
        if (menuIds == null || menuIds.length == 0) {
            return rows;
        }
        List<SysRoleMenuSaveReq> list = new ArrayList<SysRoleMenuSaveReq>();
        for (Long menuId : menuIds) {
            SysRoleMenuSaveReq rm = new SysRoleMenuSaveReq();
            rm.setRoleId(role.getRoleId());
            rm.setMenuId(menuId);
            list.add(rm);
        }
        rows = roleMenuMapper.batchRoleMenu(list);
        return rows;
    }

    /**
     * 通过角色ID删除角色
     *
     * @param roleId 角色ID
     * @return 结果
     */
    @Override
    @Transactional
    public int deleteRoleById(Long roleId) {
        SysRoleVo existing = selectRoleById(roleId);
        if (existing == null) {
            throw new ServiceException("角色不存在");
        }
        orgAccessService.assertRecord(existing.getCompanyType(), existing.getCompanyId());
        roleMenuMapper.deleteRoleMenuByRoleId(roleId);
        return roleMapper.deleteRoleById(roleId);
    }

    /**
     * 批量删除角色信息
     *
     * @param roleIds 需要删除的角色ID
     * @return 结果
     */
    @Override
    @Transactional
    public int deleteRoleByIds(Long[] roleIds) {
        for (Long roleId : roleIds) {
            checkRoleAllowed(new SysRoleVo(roleId));
            SysRoleVo role = selectRoleById(roleId);
            if (role == null) {
                throw new ServiceException("角色不存在");
            }
            orgAccessService.assertRecord(role.getCompanyType(), role.getCompanyId());
            if (countUserRoleByRoleId(roleId) > 0) {
                throw new ServiceException(String.format("%1$s已分配,不能删除", role.getRoleName()));
            }
        }
        // 删除角色与菜单关联
        roleMenuMapper.deleteRoleMenu(roleIds);
        return roleMapper.deleteRoleByIds(roleIds);
    }

    /**
     * 取消授权用户角色
     *
     * @param userRole 用户和角色关联信息
     * @return 结果
     */
    @Override
    public int deleteAuthUser(SysUserRoleSaveReq userRole) {
        return userRoleMapper.deleteUserRoleInfo(userRole);
    }

    /**
     * 批量取消授权用户角色
     *
     * @param roleId  角色ID
     * @param userIds 需要取消授权的用户数据ID
     * @return 结果
     */
    @Override
    public int deleteAuthUsers(Long roleId, Long[] userIds) {
        return userRoleMapper.deleteUserRoleInfos(roleId, userIds);
    }

    /**
     * 批量选择授权用户角色
     *
     * @param roleId  角色ID
     * @param userIds 需要删除的用户数据ID
     * @return 结果
     */
    @Override
    public int insertAuthUsers(Long roleId, Long[] userIds) {
        SysRoleVo role = selectRoleById(roleId);
        if (role == null) {
            throw new ServiceException("角色不存在");
        }
        orgAccessService.assertRecord(role.getCompanyType(), role.getCompanyId());
        orgAccessService.assertUsersInOrg(userIds, OrgType.normalize(role.getCompanyType()), role.getCompanyId());
        List<SysUserRoleSaveReq> list = new ArrayList<SysUserRoleSaveReq>();
        for (Long userId : userIds) {
            SysUserRoleSaveReq ur = new SysUserRoleSaveReq();
            ur.setUserId(userId);
            ur.setRoleId(roleId);
            list.add(ur);
        }
        return userRoleMapper.batchUserRole(list);
    }
}

