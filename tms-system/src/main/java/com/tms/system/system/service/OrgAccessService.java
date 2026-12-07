package com.tms.system.system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.tms.common.core.domain.model.AuthUser;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.constant.UserConstants;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.domain.vo.TmsCustomerVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.resource.mapper.TmsCustomerMapper;
import com.tms.system.system.domain.CustomerCarrierScoped;
import com.tms.system.system.domain.OrgScopedQuery;
import com.tms.system.system.domain.dto.SysDeptSaveReq;
import com.tms.system.system.domain.dto.SysPostSaveReq;
import com.tms.system.system.domain.dto.SysRoleSaveReq;
import com.tms.system.system.domain.enums.OrgType;

import com.tms.system.system.domain.vo.SysDeptVo;
import com.tms.system.system.domain.vo.SysPostVo;
import com.tms.system.system.domain.vo.SysRoleVo;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.mapper.SysDeptMapper;
import com.tms.system.system.mapper.SysPostMapper;
import com.tms.system.system.mapper.SysRoleMapper;
import com.tms.system.system.mapper.SysUserMapper;

/**
 * 按登录人所属公司限制部门、用户、岗位。平台内部和超级管理员不过滤。
 */
@Service
public class OrgAccessService {
    @Autowired
    private SysUserMapper userMapper;

    @Autowired
    private SysDeptMapper deptMapper;

    @Autowired
    private SysPostMapper postMapper;

    @Autowired
    private SysRoleMapper roleMapper;

    @Autowired
    private TmsCustomerMapper customerMapper;

    @Autowired
    private TmsCarrierMapper carrierMapper;

    /**
     * 获取当前登录用户
     * <p>优先用登录缓存，避免在 PageHelper.startPage 之后再查库把分页 ThreadLocal 消耗掉。</p>
     *
     * @return 当前登录用户信息
     */
    public SysUserVo currentUser() {
        try {
            LoginUser loginUser = SecurityUtils.getLoginUser();
            AuthUser authUser = loginUser != null ? loginUser.getUser() : null;
            if (authUser instanceof SysUserVo cached && cached.getUserId() != null) {
                cached.setCompanyType(OrgType.normalize(cached.getCompanyType()));
                return cached;
            }
        } catch (Exception ignored) {
            // 无登录上下文时回落库查询
        }
        SysUserVo user = userMapper.selectUserById(SecurityUtils.getUserId());
        if (user == null) {
            throw new ServiceException("用户不存在");
        }
        user.setCompanyType(OrgType.normalize(user.getCompanyType()));
        return user;
    }

    /**
     * 判断当前用户是否可查看全部组织数据
     *
     * @param user 用户信息
     * @return 为 true 表示超管或平台账号，不做公司隔离
     */
    public boolean seesAll(SysUserVo user) {
        return user != null && (user.isAdmin() || OrgType.isPlatform(user.getCompanyType()));
    }

    /**
     * 为组织范围查询注入公司过滤条件
     * <p>非平台账号注入 companyType / companyId；平台与超管不过滤。各列表 Query 实现 {@link OrgScopedQuery} 后统一调用本方法即可。</p>
     *
     * @param query 组织范围查询条件
     */
    public void applyQuery(OrgScopedQuery query) {
        if (query == null) {
            return;
        }
        SysUserVo operator = currentUser();
        if (seesAll(operator)) {
            return;
        }
        query.setCompanyType(operator.getCompanyType());
        query.setCompanyId(operator.getCompanyId() == null ? -1L : operator.getCompanyId());
    }

    /**
     * 为订单或合同列表注入客户或承运商范围
     * <p>平台查全量；客户按 customerId；承运商按 carrierId。</p>
     *
     * @param query 客户承运商范围查询条件
     */
    public void applyCustomerCarrierScope(CustomerCarrierScoped query) {
        if (query == null) {
            return;
        }
        SysUserVo operator = currentUser();
        if (seesAll(operator)) {
            return;
        }
        Long companyId = operator.getCompanyId() == null ? -1L : operator.getCompanyId();
        if (OrgType.isCustomer(operator.getCompanyType())) {
            query.setCustomerId(companyId);
            return;
        }
        if (OrgType.isCarrier(operator.getCompanyType())) {
            query.setCarrierId(companyId);
            return;
        }
        query.setCustomerId(-1L);
        query.setCarrierId(-1L);
    }

    /**
     * 校验当前账号是否有权访问指定公司数据
     *
     * @param companyType 公司类型
     * @param companyId 公司ID
     */
    public void assertRecord(String companyType, Long companyId) {
        SysUserVo operator = currentUser();
        if (seesAll(operator)) {
            return;
        }
        if (!OrgType.same(operator.getCompanyType(), operator.getCompanyId(), companyType, companyId)) {
            throw new ServiceException("无权访问该数据");
        }
    }

    /**
     * 准备部门保存请求的公司归属
     * <p>平台可指定客户或承运商；平台内部公司 ID 固定为 0。修改时不改变所属公司。</p>
     *
     * @param dept 部门保存请求
     * @param update 是否为修改
     */
    public void prepareDept(SysDeptSaveReq dept, boolean update) {
        SysUserVo operator = currentUser();
        if (update) {
            SysDeptVo existing = deptMapper.selectDeptById(dept.getDeptId());
            if (existing == null) {
                throw new ServiceException("部门不存在");
            }
            assertRecord(existing.getCompanyType(), existing.getCompanyId());
            assertParentSameOrg(dept.getParentId(), existing.getCompanyType(), existing.getCompanyId());
            dept.setCompanyType(OrgType.normalize(existing.getCompanyType()));
            dept.setCompanyId(existing.getCompanyId());
            return;
        }
        String companyType;
        Long companyId;
        if (!seesAll(operator)) {
            if (operator.getCompanyId() == null) {
                throw new ServiceException("当前账号未绑定公司");
            }
            companyType = operator.getCompanyType();
            companyId = operator.getCompanyId();
        } else {
            companyType = chosenType(dept.getCompanyType());
            companyId = chosenId(companyType, dept.getCompanyId());
        }
        assertParentSameOrg(dept.getParentId(), companyType, companyId);
        dept.setCompanyType(companyType);
        dept.setCompanyId(companyId);
    }

    /**
     * 准备角色保存请求的公司归属
     * <p>平台内部 company_id 固定为 0；客户、承运商写入对应公司。修改时不改变所属公司。</p>
     *
     * @param role 角色保存请求
     * @param update 是否为修改
     */
    public void prepareRole(SysRoleSaveReq role, boolean update) {
        SysUserVo operator = currentUser();
        if (update) {
            SysRoleVo existing = roleMapper.selectRoleById(role.getRoleId());
            if (existing == null) {
                throw new ServiceException("角色不存在");
            }
            assertRecord(existing.getCompanyType(), existing.getCompanyId());
            role.setCompanyType(OrgType.normalize(existing.getCompanyType()));
            role.setCompanyId(existing.getCompanyId());
            return;
        }
        if (!seesAll(operator)) {
            if (operator.getCompanyId() == null) {
                throw new ServiceException("当前账号未绑定公司");
            }
            role.setCompanyType(operator.getCompanyType());
            role.setCompanyId(operator.getCompanyId());
            return;
        }
        String companyType = chosenType(role.getCompanyType());
        role.setCompanyType(companyType);
        role.setCompanyId(chosenId(companyType, role.getCompanyId()));
    }

    /**
     * 准备岗位保存请求的公司归属
     * <p>岗位跟随所属部门的公司；客户、承运商只能维护本公司岗位。</p>
     *
     * @param post 岗位保存请求
     * @param update 是否为修改
     */
    public void preparePost(SysPostSaveReq post, boolean update) {
        SysUserVo operator = currentUser();
        SysPostVo existing = null;
        if (update) {
            existing = postMapper.selectPostById(post.getPostId());
            if (existing == null) {
                throw new ServiceException("岗位不存在");
            }
            assertRecord(existing.getCompanyType(), existing.getCompanyId());
        }
        if (post.getDeptId() != null) {
            SysDeptVo dept = deptMapper.selectDeptById(post.getDeptId());
            if (dept == null) {
                throw new ServiceException("归属部门不存在");
            }
            assertRecord(dept.getCompanyType(), dept.getCompanyId());
            if (existing != null && !OrgType.same(existing.getCompanyType(), existing.getCompanyId(), dept.getCompanyType(), dept.getCompanyId())) {
                throw new ServiceException("不能把岗位调整到其他公司");
            }
            post.setCompanyType(OrgType.normalize(dept.getCompanyType()));
            post.setCompanyId(dept.getCompanyId());
            return;
        }
        if (!seesAll(operator)) {
            if (operator.getCompanyId() == null) {
                throw new ServiceException("当前账号未绑定公司");
            }
            post.setCompanyType(operator.getCompanyType());
            post.setCompanyId(operator.getCompanyId());
            return;
        }
        post.setCompanyType(OrgType.PLATFORM.getCode());
        post.setCompanyId(OrgType.PLATFORM_ORG_ID);
    }

    /**
     * 校验用户列表均属于指定公司
     *
     * @param userIds 用户ID数组
     * @param companyType 公司类型
     * @param companyId 公司ID
     */
    public void assertUsersInOrg(Long[] userIds, String companyType, Long companyId) {
        if (userIds == null) {
            return;
        }
        for (Long userId : userIds) {
            if (userId == null) {
                continue;
            }
            SysUserVo user = userMapper.selectUserById(userId);
            if (user == null || !OrgType.same(companyType, companyId, user.getCompanyType(), user.getCompanyId())) {
                throw new ServiceException("用户不属于当前公司");
            }
        }
    }

    /**
     * 校验部门与岗位存在且属于指定公司
     *
     * @param deptId 部门ID
     * @param postId 岗位ID
     * @param companyType 公司类型
     * @param companyId 公司ID
     */
    public void assertDeptAndPost(String deptId, String postId, String companyType, Long companyId) {
        if (StringUtils.isEmpty(deptId) || StringUtils.isEmpty(postId)) {
            throw new ServiceException(StringUtils.isEmpty(deptId) ? "请选择归属部门" : "请选择岗位");
        }
        Long deptKey = parseId(deptId, "归属部门不正确");
        Long postKey = parseId(postId, "岗位不正确");
        SysDeptVo dept = deptMapper.selectDeptById(deptKey);
        if (dept == null || !OrgType.same(companyType, companyId, dept.getCompanyType(), dept.getCompanyId())) {
            throw new ServiceException("归属部门不属于当前公司");
        }
        SysPostVo post = postMapper.selectPostById(postKey);
        if (post == null || !OrgType.same(companyType, companyId, post.getCompanyType(), post.getCompanyId())) {
            throw new ServiceException("岗位不属于当前公司");
        }
    }

    /**
     * 校验上级部门与指定公司归属一致
     *
     * @param parentId 上级部门ID
     * @param companyType 公司类型
     * @param companyId 公司ID
     */
    private void assertParentSameOrg(Long parentId, String companyType, Long companyId) {
        if (parentId == null || parentId == 0L) {
            return;
        }
        SysDeptVo parent = deptMapper.selectDeptById(parentId);
        if (parent == null) {
            throw new ServiceException("上级部门不存在");
        }
        assertRecord(parent.getCompanyType(), parent.getCompanyId());
        if (!OrgType.same(companyType, companyId, parent.getCompanyType(), parent.getCompanyId())) {
            throw new ServiceException("上级部门不属于同一公司");
        }
    }

    /**
     * 解析并规范化公司类型
     * <p>平台内部公司 ID 固定为 0；客户、承运商必须是启用中的主数据。</p>
     *
     * @param companyType 公司类型
     * @return 规范化后的公司类型
     */
    private String chosenType(String companyType) {
        return OrgType.isCustomer(companyType) || OrgType.isCarrier(companyType) ? companyType : OrgType.PLATFORM.getCode();
    }

    /**
     * 解析并校验公司ID
     *
     * @param companyType 公司类型
     * @param companyId 公司ID
     * @return 校验通过的公司ID
     */
    private Long chosenId(String companyType, Long companyId) {
        if (OrgType.isPlatform(companyType)) {
            return OrgType.PLATFORM_ORG_ID;
        }
        if (companyId == null) {
            throw new ServiceException(OrgType.isCustomer(companyType) ? "请选择所属客户" : "请选择所属承运商");
        }
        if (OrgType.isCustomer(companyType)) {
            TmsCustomerVo customer = customerMapper.selectCustomerById(companyId);
            if (customer == null) {
                throw new ServiceException("所属客户不存在");
            }
            if (StringUtils.isNotEmpty(customer.getStatus()) && !UserConstants.NORMAL.equals(customer.getStatus())) {
                throw new ServiceException("所属客户已停用");
            }
            return companyId;
        }
        TmsCarrierVo carrier = carrierMapper.selectCarrierById(companyId);
        if (carrier == null) {
            throw new ServiceException("所属承运商不存在");
        }
        if (StringUtils.isNotEmpty(carrier.getStatus()) && !UserConstants.NORMAL.equals(carrier.getStatus())) {
            throw new ServiceException("所属承运商已停用");
        }
        return companyId;
    }

    /**
     * 将字符串解析为 Long 类型ID
     *
     * @param value 待解析字符串
     * @param message 解析失败时的异常提示
     * @return 解析得到的ID
     */
    private Long parseId(String value, String message) {
        try {
            return Long.valueOf(value);
        } catch (NumberFormatException ex) {
            throw new ServiceException(message);
        }
    }
}
