package com.tms.system.system.service.impl;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.tms.common.constant.UserConstants;
import com.tms.common.core.domain.TreeSelect;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.domain.dto.SysDeptQuery;
import com.tms.system.system.domain.dto.SysDeptSaveReq;
import com.tms.system.system.domain.vo.SysDeptVo;
import com.tms.system.system.mapper.SysDeptMapper;
import com.tms.system.system.service.ISysDeptService;
import com.tms.system.system.service.OrgAccessService;

/**
 * 部门管理 服务实现
 *
 * @author tms
 */
@Service
public class SysDeptServiceImpl implements ISysDeptService {
    public static final Long DEPT_ROOT_ID = 0L;

    @Autowired
    private SysDeptMapper deptMapper;

    @Autowired
    private OrgAccessService orgAccessService;

    /**
     * 查询部门管理数据
     *
     * @param query 部门查询条件
     * @return 部门列表
     */
    @Override
    public List<SysDeptVo> selectDeptList(SysDeptQuery query) {
        SysDeptQuery safeQuery = query == null ? new SysDeptQuery() : query;
        orgAccessService.applyQuery(safeQuery);
        return deptMapper.selectDeptList(safeQuery);
    }

    /**
     * 查询部门树结构信息
     *
     * @param depts 部门列表
     * @return 部门树结构列表
     */
    @Override
    public List<SysDeptVo> buildDeptTree(List<SysDeptVo> depts) {
        List<SysDeptVo> returnList = new ArrayList<>();
        List<Long> tempList = depts.stream().map(SysDeptVo::getDeptId).toList();
        for (SysDeptVo dept : depts) {
            if (!tempList.contains(dept.getParentId())) {
                recursionFn(depts, dept);
                returnList.add(dept);
            }
        }
        if (returnList.isEmpty()) {
            returnList = depts;
        }
        return returnList;
    }

    /**
     * 构建前端所需要下拉树结构
     *
     * @param depts 部门列表
     * @return 下拉树结构列表
     */
    @Override
    public List<TreeSelect> buildDeptTreeSelect(List<SysDeptVo> depts) {
        List<SysDeptVo> deptTrees = buildDeptTree(depts);
        return deptTrees.stream().map(this::toTreeSelect).collect(Collectors.toList());
    }

    /**
     * 根据部门ID查询信息
     *
     * @param deptId 部门ID
     * @return 部门信息
     */
    @Override
    public SysDeptVo selectDeptById(Long deptId) {
        SysDeptVo dept = deptMapper.selectDeptById(deptId);
        if (dept != null) {
            orgAccessService.assertRecord(dept.getCompanyType(), dept.getCompanyId());
        }
        return dept;
    }

    /**
     * 是否存在部门子节点
     *
     * @param deptId 部门ID
     * @return 结果 true 存在 false 不存在
     */
    @Override
    public boolean hasChildByDeptId(Long deptId) {
        return deptMapper.hasChildByDeptId(deptId) > 0;
    }

    /**
     * 校验部门名称是否唯一
     *
     * @param dept 部门保存参数
     * @return 结果
     */
    @Override
    public boolean checkDeptNameUnique(SysDeptSaveReq dept) {
        long deptId = StringUtils.isNull(dept.getDeptId()) ? -1L : dept.getDeptId();
        Long parentId = dept.getParentId() == null ? DEPT_ROOT_ID : dept.getParentId();
        SysDeptVo info = deptMapper.checkDeptNameUnique(dept.getDeptName(), parentId);
        if (StringUtils.isNotNull(info) && info.getDeptId() != deptId) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 新增保存部门信息
     *
     * @param dept 部门保存参数
     * @return 结果
     */
    @Override
    public int insertDept(SysDeptSaveReq dept) {
        orgAccessService.prepareDept(dept, false);
        if (dept.getParentId() == null) {
            dept.setParentId(DEPT_ROOT_ID);
        }
        if (DEPT_ROOT_ID.equals(dept.getParentId())) {
            dept.setAncestors("0");
        } else {
            SysDeptVo parent = deptMapper.selectDeptById(dept.getParentId());
            if (parent == null || UserConstants.DEL_DELETED.equals(parent.getIsDel())) {
                throw new ServiceException("上级部门不存在");
            }
            if (!UserConstants.NORMAL.equals(parent.getStatus())) {
                throw new ServiceException("部门停用，不允许新增");
            }
            dept.setAncestors(parent.getAncestors() + "," + parent.getDeptId());
        }
        if (StringUtils.isEmpty(dept.getStatus())) {
            dept.setStatus(UserConstants.NORMAL);
        }
        return deptMapper.insertDept(dept);
    }

    /**
     * 修改保存部门信息
     *
     * @param dept 部门保存参数
     * @return 结果
     */
    @Override
    public int updateDept(SysDeptSaveReq dept) {
        orgAccessService.prepareDept(dept, true);
        if (dept.getParentId() == null) {
            dept.setParentId(DEPT_ROOT_ID);
        }
        SysDeptVo newParentDept = DEPT_ROOT_ID.equals(dept.getParentId())
                ? null
                : deptMapper.selectDeptById(dept.getParentId());
        SysDeptVo oldDept = deptMapper.selectDeptById(dept.getDeptId());
        if (StringUtils.isNotNull(oldDept)) {
            String newAncestors = newParentDept == null
                    ? "0"
                    : newParentDept.getAncestors() + "," + newParentDept.getDeptId();
            String oldAncestors = oldDept.getAncestors();
            dept.setAncestors(newAncestors);
            updateDeptChildren(dept.getDeptId(), newAncestors, oldAncestors);
        }
        int result = deptMapper.updateDept(dept);
        if (UserConstants.NORMAL.equals(dept.getStatus()) && StringUtils.isNotEmpty(dept.getAncestors())
                && !StringUtils.equals("0", dept.getAncestors())) {
            updateParentDeptStatusNormal(dept);
        }
        return result;
    }

    private void updateParentDeptStatusNormal(SysDeptSaveReq dept) {
        String ancestors = dept.getAncestors();
        if (StringUtils.isEmpty(ancestors)) {
            return;
        }
        String[] parts = ancestors.split(",");
        Long[] deptIds = new Long[parts.length];
        for (int i = 0; i < parts.length; i++) {
            deptIds[i] = Long.valueOf(parts[i].trim());
        }
        deptMapper.updateDeptStatusNormal(deptIds);
    }

    /**
     * 更新子部门祖先链
     */
    public void updateDeptChildren(Long deptId, String newAncestors, String oldAncestors) {
        List<SysDeptVo> children = deptMapper.selectChildrenDeptById(deptId);
        List<SysDeptSaveReq> updates = new ArrayList<>();
        for (SysDeptVo child : children) {
            SysDeptSaveReq item = new SysDeptSaveReq();
            item.setDeptId(child.getDeptId());
            item.setAncestors(child.getAncestors().replaceFirst(oldAncestors, newAncestors));
            updates.add(item);
        }
        if (!updates.isEmpty()) {
            deptMapper.updateDeptChildren(updates);
        }
    }

    /**
     * 删除部门管理信息
     *
     * @param deptId 部门ID
     * @return 结果
     */
    @Override
    public int deleteDeptById(Long deptId) {
        SysDeptVo existing = deptMapper.selectDeptById(deptId);
        if (existing != null) {
            orgAccessService.assertRecord(existing.getCompanyType(), existing.getCompanyId());
        }
        return deptMapper.deleteDeptById(deptId);
    }

    private TreeSelect toTreeSelect(SysDeptVo dept) {
        TreeSelect node = new TreeSelect();
        node.setId(dept.getDeptId());
        node.setLabel(dept.getDeptName());
        node.setDisabled("1".equals(dept.getStatus()));
        List<SysDeptVo> children = dept.getChildren();
        if (children != null && !children.isEmpty()) {
            node.setChildren(children.stream().map(this::toTreeSelect).collect(Collectors.toList()));
        }
        return node;
    }

    private void recursionFn(List<SysDeptVo> list, SysDeptVo t) {
        List<SysDeptVo> childList = getChildList(list, t);
        t.setChildren(childList);
        for (SysDeptVo tChild : childList) {
            if (hasChild(list, tChild)) {
                recursionFn(list, tChild);
            }
        }
    }

    private List<SysDeptVo> getChildList(List<SysDeptVo> list, SysDeptVo t) {
        List<SysDeptVo> tlist = new ArrayList<>();
        Iterator<SysDeptVo> it = list.iterator();
        while (it.hasNext()) {
            SysDeptVo n = it.next();
            if (StringUtils.isNotNull(n.getParentId()) && n.getParentId().longValue() == t.getDeptId().longValue()) {
                tlist.add(n);
            }
        }
        return tlist;
    }

    private boolean hasChild(List<SysDeptVo> list, SysDeptVo t) {
        return !getChildList(list, t).isEmpty();
    }
}

