package com.tms.system.system.service.impl;

import com.tms.common.constant.UserConstants;
import com.tms.common.core.domain.TreeSelect;
import com.tms.common.core.text.Convert;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.PageUtils;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.system.domain.dto.SysMenuQuery;
import com.tms.system.system.domain.dto.SysMenuSaveReq;
import com.tms.system.system.domain.enums.MenuType;
import com.tms.system.system.domain.enums.OrgType;
import com.tms.system.system.domain.vo.AuthMenuVo;
import com.tms.system.system.domain.vo.SysMenuVo;
import com.tms.system.system.domain.vo.SysRoleVo;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.mapper.SysMenuMapper;
import com.tms.system.system.mapper.SysRoleMapper;
import com.tms.system.system.mapper.SysRoleMenuMapper;
import com.tms.system.system.mapper.SysUserMapper;
import com.tms.system.system.service.ISysMenuService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * 菜单 业务层处理
 *
 * @author tms
 */
@Service
public class SysMenuServiceImpl implements ISysMenuService {
    public static final Long MENU_ROOT_ID = 0L;
    /**
     * 同级菜单按 sys_menu.order_num，再按 menu_id 稳定排序
     */
    private static final Comparator<SysMenuVo> MENU_ORDER = Comparator
            .comparing(SysMenuVo::getOrderNum, Comparator.nullsLast(Integer::compareTo))
            .thenComparing(SysMenuVo::getMenuId, Comparator.nullsLast(Long::compareTo));
    /**
     * 菜单层级上限，防止父级链路成环时一直向上查
     */
    private static final int MAX_MENU_LEVEL = 32;
    private static final Logger log = LoggerFactory.getLogger(SysMenuServiceImpl.class);
    @Autowired
    private SysMenuMapper menuMapper;

    @Autowired
    private SysRoleMapper roleMapper;

    @Autowired
    private SysRoleMenuMapper roleMenuMapper;

    @Autowired
    private SysUserMapper userMapper;

    /**
     * 根据用户查询系统菜单列表
     *
     * @param userId 用户ID
     * @return 菜单列表
     */
    @Override
    public List<SysMenuVo> selectMenuList(Long userId) {
        return selectMenuList(new SysMenuQuery(), userId);
    }

    /**
     * 根据用户查询系统菜单列表
     *
     * @param query  菜单查询条件
     * @param userId 用户ID
     * @return 菜单列表
     */
    @Override
    public List<SysMenuVo> selectMenuList(SysMenuQuery query, Long userId) {
        SysMenuQuery menu = query == null ? new SysMenuQuery() : query;
        List<SysMenuVo> menuList;
        if (grantsAllMenus(userId)) {
            menuList = menuMapper.selectMenuList(menu);
        } else {
            menu.getParams().put("userId", userId);
            menuList = menuMapper.selectMenuListByUserId(menu);
        }
        return menuList;
    }

    /**
     * 菜单管理列表（懒加载返回直属子级，否则返回树）
     *
     * @param query  菜单查询条件
     * @param userId 用户ID
     * @return 菜单树或子级
     */
    @Override
    public List<SysMenuVo> selectMenuManageList(SysMenuQuery query, Long userId) {
        SysMenuQuery menu = query == null ? new SysMenuQuery() : query;
        boolean lazy = Boolean.TRUE.equals(menu.getLazy());
        if (lazy && menu.getParentId() == null) {
            menu.setParentId(MENU_ROOT_ID);
        }
        List<SysMenuVo> menus = selectMenuList(menu, userId);
        if (lazy) {
            return menus;
        }
        // 角色授权等场景：当前用户只有子菜单/按钮时，补齐祖先，避免父级缺失导致树被拍平
        menus = fillAncestorMenus(menus, MENU_ROOT_ID);
        return buildMenuTree(menus);
    }

    /**
     * 查询全部系统菜单列表
     *
     * @return 菜单列表
     */
    @Override
    public List<SysMenuVo> selectAllMenuList() {
        List<SysMenuVo> menus = menuMapper.selectMenuAllList();
        return buildMenuTreeByParentId(menus, MENU_ROOT_ID);
    }

    /**
     * 角色授权菜单树
     * <p>无权限的模块不展示；若某菜单下仅有按钮/页面/菜单任一权限，则展开该菜单下全部子节点。</p>
     *
     * @param userId 当前用户ID
     * @param roleId 编辑中的角色ID，新增时传 null
     * @return 授权菜单树
     */
    @Override
    public List<SysMenuVo> selectRoleGrantMenuTree(Long userId, Long roleId) {
        // 新增角色：超管给全量；普通用户按自身权限范围补全
        if (roleId == null && grantsAllMenus(userId)) {
            return selectAllMenuList();
        }
        List<SysMenuVo> allFlat = menuMapper.selectMenuAllList();
        if (allFlat == null || allFlat.isEmpty()) {
            return new ArrayList<>();
        }
        Map<Long, SysMenuVo> byId = new HashMap<>();
        Map<Long, List<SysMenuVo>> childrenByParent = new HashMap<>();
        for (SysMenuVo menu : allFlat) {
            if (menu == null || menu.getMenuId() == null || menu.getParentId() == null) {
                continue;
            }
            byId.put(menu.getMenuId(), menu);
            childrenByParent.computeIfAbsent(menu.getParentId(), key -> new ArrayList<>()).add(menu);
        }

        Set<Long> seedIds = new HashSet<>();
        if (roleId != null) {
            // 编辑：以角色已分配为种子——未分配过的模块（如运输合同）不展示
            List<Long> roleMenuIds = menuMapper.selectMenuListByRoleId(roleId, false);
            if (roleMenuIds != null) {
                seedIds.addAll(roleMenuIds);
            }
        }
        if (!grantsAllMenus(userId)) {
            // 非超管：只能在自己权限范围内授权
            List<SysMenuVo> userMenus = selectMenuList(userId);
            for (SysMenuVo menu : userMenus) {
                if (menu != null && menu.getMenuId() != null) {
                    seedIds.add(menu.getMenuId());
                }
            }
        }
        if (seedIds.isEmpty()) {
            // 编辑角色尚无菜单时，超管回退全量以便首次勾选
            return grantsAllMenus(userId) ? selectAllMenuList() : new ArrayList<>();
        }

        Set<Long> includeIds = completeRoleGrantScope(seedIds, byId, childrenByParent);
        List<SysMenuVo> scoped = new ArrayList<>();
        for (SysMenuVo menu : allFlat) {
            if (menu != null && menu.getMenuId() != null && includeIds.contains(menu.getMenuId())) {
                menu.setChildren(null);
                scoped.add(menu);
            }
        }
        return buildMenuTreeByParentId(scoped, MENU_ROOT_ID);
    }

    /**
     * 种子权限所在「目录/菜单」补全其全部子孙，并补齐祖先链路。
     */
    private Set<Long> completeRoleGrantScope(
            Set<Long> seedIds,
            Map<Long, SysMenuVo> byId,
            Map<Long, List<SysMenuVo>> childrenByParent) {
        Set<Long> includeIds = new HashSet<>();
        for (Long seedId : seedIds) {
            SysMenuVo scopeRoot = findRoleGrantScopeRoot(seedId, byId);
            if (scopeRoot == null || scopeRoot.getMenuId() == null) {
                continue;
            }
            addSelfAndDescendants(scopeRoot.getMenuId(), childrenByParent, includeIds);
            Long parentId = scopeRoot.getParentId();
            while (parentId != null && !MENU_ROOT_ID.equals(parentId)) {
                if (!includeIds.add(parentId)) {
                    break;
                }
                SysMenuVo parent = byId.get(parentId);
                if (parent == null) {
                    break;
                }
                parentId = parent.getParentId();
            }
        }
        return includeIds;
    }

    /**
     * 从当前节点向上找到最近的目录/菜单，作为补全范围根。
     */
    private SysMenuVo findRoleGrantScopeRoot(Long menuId, Map<Long, SysMenuVo> byId) {
        SysMenuVo current = byId.get(menuId);
        while (current != null) {
            if (MenuType.DIRECTORY.matches(current.getMenuType())
                    || MenuType.MENU.matches(current.getMenuType())) {
                return current;
            }
            Long parentId = current.getParentId();
            if (parentId == null || MENU_ROOT_ID.equals(parentId)) {
                return current;
            }
            current = byId.get(parentId);
        }
        return byId.get(menuId);
    }

    private void addSelfAndDescendants(
            Long menuId,
            Map<Long, List<SysMenuVo>> childrenByParent,
            Set<Long> includeIds) {
        if (menuId == null || !includeIds.add(menuId)) {
            return;
        }
        List<SysMenuVo> children = childrenByParent.get(menuId);
        if (children == null || children.isEmpty()) {
            return;
        }
        for (SysMenuVo child : children) {
            if (child != null) {
                addSelfAndDescendants(child.getMenuId(), childrenByParent, includeIds);
            }
        }
    }

    /**
     * 查询全部菜单权限标识
     *
     * @return 权限列表
     */
    @Override
    public Set<String> selectMenuPerms() {
        List<String> perms = menuMapper.selectMenuPerms();
        Set<String> permsSet = new HashSet<>();
        for (String perm : perms) {
            if (StringUtils.isNotEmpty(perm)) {
                permsSet.addAll(Arrays.asList(perm.trim().split(",")));
            }
        }
        return permsSet;
    }

    /**
     * 根据用户ID查询权限
     *
     * @param userId 用户ID
     * @return 权限列表
     */
    @Override
    public Set<String> selectMenuPermsByUserId(Long userId) {
        List<String> perms = menuMapper.selectMenuPermsByUserId(userId);
        Set<String> permsSet = new HashSet<>();
        for (String perm : perms) {
            if (StringUtils.isNotEmpty(perm)) {
                permsSet.addAll(Arrays.asList(perm.trim().split(",")));
            }
        }
        return permsSet;
    }

    /**
     * 根据角色ID查询权限
     *
     * @param roleId 角色ID
     * @return 权限列表
     */
    @Override
    public Set<String> selectMenuPermsByRoleId(Long roleId) {
        List<String> perms = menuMapper.selectMenuPermsByRoleId(roleId);
        Set<String> permsSet = new HashSet<>();
        for (String perm : perms) {
            if (StringUtils.isNotEmpty(perm)) {
                permsSet.addAll(Arrays.asList(perm.trim().split(",")));
            }
        }
        return permsSet;
    }

    /**
     * 根据用户ID查询菜单树信息
     *
     * @param userId 用户ID
     * @return 菜单列表
     */
    @Override
    public List<SysMenuVo> selectMenuTreeByUserId(Long userId) {
        // 路由树必须全量查询；清理可能残留的 PageHelper 分页（默认 pageSize=10 会只查出前 10 个顶级目录）
        PageUtils.clearPage();
        List<SysMenuVo> menus;
        if (grantsAllMenus(userId)) {
            menus = menuMapper.selectMenuTreeAll();
        } else {
            // 查出的按钮只用来定位所属菜单，本身不进路由
            menus = retainAuthRouteMenus(menuMapper.selectMenuTreeByUserId(userId));
        }
        // 同级 order_num 在 buildMenuTreeByParentId 内统一排序
        return buildMenuTreeByParentId(menus, MENU_ROOT_ID);
    }

    /**
     * 只勾了按钮：路由里只留该按钮所属菜单。
     * 勾了页面：页面和它所属的菜单都留。按钮本身不留。
     */
    private List<SysMenuVo> retainAuthRouteMenus(List<SysMenuVo> granted) {
        if (granted == null || granted.isEmpty()) {
            return granted == null ? new ArrayList<>() : granted;
        }
        Map<Long, SysMenuVo> loaded = new LinkedHashMap<>();
        for (SysMenuVo menu : granted) {
            if (menu != null && menu.getMenuId() != null) {
                loaded.put(menu.getMenuId(), menu);
            }
        }
        Map<Long, SysMenuVo> kept = new LinkedHashMap<>();
        for (SysMenuVo menu : granted) {
            if (menu == null || menu.getMenuId() == null) {
                continue;
            }
            if (MenuType.BUTTON.matches(menu.getMenuType())) {
                SysMenuVo owner = findOwningMenu(menu, loaded);
                if (owner != null) {
                    kept.putIfAbsent(owner.getMenuId(), owner);
                }
                continue;
            }
            kept.putIfAbsent(menu.getMenuId(), menu);
            if (MenuType.PAGE.matches(menu.getMenuType())) {
                SysMenuVo owner = findOwningMenu(menu, loaded);
                if (owner != null) {
                    kept.putIfAbsent(owner.getMenuId(), owner);
                }
            }
        }
        return new ArrayList<>(kept.values());
    }

    /**
     * 从按钮或页面向上找到类型为菜单的节点。中间的页面不当作所属菜单。
     */
    private SysMenuVo findOwningMenu(SysMenuVo node, Map<Long, SysMenuVo> loaded) {
        Long parentId = node.getParentId();
        int level = 0;
        while (parentId != null && !MENU_ROOT_ID.equals(parentId) && level++ < MAX_MENU_LEVEL) {
            SysMenuVo parent = loaded.get(parentId);
            if (parent == null) {
                parent = menuMapper.selectMenuById(parentId);
                if (parent == null || parent.getMenuId() == null) {
                    return null;
                }
                loaded.put(parent.getMenuId(), parent);
            }
            if (MenuType.MENU.matches(parent.getMenuType())) {
                return parent;
            }
            parentId = parent.getParentId();
        }
        return null;
    }

    /**
     * 是否授予全部菜单
     * <p>平台内部的超级管理员（用户 ID 为 1，或平台内部且角色权限字符为 admin）返回全部菜单；
     * 客户、承运商里权限字符同为 admin 的角色不走这条，只按本公司角色菜单返回。</p>
     *
     * @param userId 用户ID
     * @return 是否授予全部菜单
     */
    @Override
    public boolean grantsAllMenus(Long userId) {
        if (SecurityUtils.isAdmin(userId)) {
            return true;
        }
        SysUserVo user = userMapper.selectUserById(userId);
        if (user == null || !OrgType.isPlatform(user.getCompanyType())) {
            return false;
        }
        List<SysRoleVo> roles = roleMapper.selectRolePermissionByUserId(userId);
        if (roles == null) {
            return false;
        }
        for (SysRoleVo role : roles) {
            if (role != null && (SysRoleVo.isAdmin(role.getRoleId()) || SysRoleVo.isAdmin(role.getRoleKey()))) {
                return true;
            }
        }
        return false;
    }

    /**
     * 根据角色ID查询菜单树信息
     *
     * @param roleId 角色ID
     * @return 选中菜单列表
     */
    @Override
    public List<Long> selectMenuListByRoleId(Long roleId) {
        SysRoleVo role = roleMapper.selectRoleById(roleId);
        return menuMapper.selectMenuListByRoleId(roleId, role.isMenuCheckStrictly());
    }

    /**
     * 构建授权路由（对齐 server /api/authRoutes 返回结构）
     *
     * @param menus 菜单树
     * @return 前端 MenuInfo 结构
     */
    @Override
    public List<AuthMenuVo> buildAuthRoutes(List<SysMenuVo> menus) {
        List<AuthMenuVo> result = new ArrayList<>();
        if (menus == null || menus.isEmpty()) {
            return result;
        }
        for (SysMenuVo menu : menus) {
            // 按钮不参与前端路由
            if (MenuType.BUTTON.matches(menu.getMenuType())) {
                continue;
            }
            AuthMenuVo node = new AuthMenuVo();
            node.setMenuId(menu.getMenuId());
            node.setPath(menu.getPath());
            node.setHidden("1".equals(String.valueOf(menu.getVisible())));
            node.setMenuType(parseMenuType(menu.getMenuType()));
            node.setMenuName(menu.getMenuName());
            node.setComponent(resolveAuthComponent(menu));
            // is_cache: 0=缓存 → keepAlive=1；与 Node keep_alive 一致
            int keepAlive = "0".equals(menu.getIsCache()) ? 1 : 0;
            node.setMeta(AuthMenuVo.buildMeta(menu.getMenuName(), menu.getIcon(), keepAlive));
            List<SysMenuVo> childMenus = menu.getChildren();
            if (StringUtils.isNotEmpty(childMenus)) {
                List<AuthMenuVo> children = buildAuthRoutes(childMenus);
                node.setChildren(children.isEmpty() ? null : children);
            } else {
                node.setChildren(null);
            }
            result.add(node);
        }
        return result;
    }

    private Integer parseMenuType(String menuType) {
        if (StringUtils.isEmpty(menuType)) {
            return 0;
        }
        try {
            return Integer.parseInt(menuType);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /**
     * 对齐 server resolveMenuComponent
     */
    private String resolveAuthComponent(SysMenuVo menu) {
        if (StringUtils.isNotEmpty(menu.getComponent())) {
            return menu.getComponent();
        }
        if (MenuType.DIRECTORY.matches(menu.getMenuType())) {
            long parentId = menu.getParentId() == null ? 0L : menu.getParentId();
            return parentId == 0L ? UserConstants.LAYOUT : UserConstants.PARENT_VIEW;
        }
        return null;
    }

    /**
     * 构建前端所需要树结构
     *
     * @param menus 菜单列表
     * @return 树结构列表
     */
    @Override
    public List<SysMenuVo> buildMenuTree(List<SysMenuVo> menus) {
        List<SysMenuVo> rootMenus = new ArrayList<>();
        Set<Long> menuIdSet = new HashSet<>();
        for (SysMenuVo menu : menus) {
            if (menu != null && menu.getMenuId() != null) {
                menuIdSet.add(menu.getMenuId());
            }
        }
        for (SysMenuVo menu : menus) {
            if (menu == null || menu.getParentId() == null) {
                continue;
            }
            // 父节点不在本次结果里，当前节点就是这棵树的根
            if (!menuIdSet.contains(menu.getParentId())) {
                recursionFn(menus, menu);
                rootMenus.add(menu);
            }
        }
        // 没有可挂的根时返回平铺列表，避免菜单管理页空白
        if (rootMenus.isEmpty()) {
            return menus;
        }
        return rootMenus;
    }

    /**
     * 构建前端所需要下拉树结构
     *
     * @param menus 菜单列表
     * @return 下拉树结构列表
     */
    @Override
    public List<TreeSelect> buildMenuTreeSelect(List<SysMenuVo> menus) {
        List<SysMenuVo> menuTrees = buildMenuTree(menus);
        return menuTrees.stream().map(this::toTreeSelect).collect(Collectors.toList());
    }

    /**
     * 菜单节点转为树选择结构，并递归子节点
     */
    private TreeSelect toTreeSelect(SysMenuVo menu) {
        TreeSelect node = new TreeSelect();
        node.setId(menu.getMenuId());
        node.setLabel(menu.getMenuName());
        List<SysMenuVo> children = menu.getChildren();
        if (children != null && !children.isEmpty()) {
            node.setChildren(children.stream().map(this::toTreeSelect).collect(Collectors.toList()));
        }
        return node;
    }

    /**
     * 根据菜单ID查询信息
     *
     * @param menuId 菜单ID
     * @return 菜单信息
     */
    @Override
    public SysMenuVo selectMenuById(Long menuId) {
        return menuMapper.selectMenuById(menuId);
    }

    /**
     * 菜单详情
     *
     * @param menuId 菜单ID
     * @return 菜单详情
     */
    @Override
    public SysMenuVo selectMenuVoById(Long menuId) {
        return selectMenuById(menuId);
    }

    /**
     * 是否存在菜单子节点
     *
     * @param menuId 菜单ID
     * @return 结果 true 存在 false 不存在
     */
    @Override
    public boolean hasChildByMenuId(Long menuId) {
        int result = menuMapper.hasChildByMenuId(menuId);
        return result > 0;
    }

    /**
     * 查询菜单是否存在角色
     *
     * @param menuId 菜单ID
     * @return 结果 true 存在 false 不存在
     */
    @Override
    public boolean checkMenuExistRole(Long menuId) {
        int result = roleMenuMapper.checkMenuExistRole(menuId);
        return result > 0;
    }

    public String generatePermsToPath(Long parentId) {
        String path = null;
        SysMenuVo sysMenuVo = menuMapper.selectMenuById(parentId);
        path = sysMenuVo.getPath();
        if (sysMenuVo.getParentId() != 0) {
            String result = generatePermsToPath(sysMenuVo.getParentId());
            if (result != null) return result + ':' + path;
        }
        return path;
    }

    public String getPerms(SysMenuSaveReq menu) {
        Long parentId = menu.getParentId();
        String segment = resolvePermSegment(menu);
        String result = generatePermsToPath(parentId);
        return result + ':' + segment;
    }

    /**
     * 按钮用 btnKey，页面用 path；兼容旧数据仅填 path 的按钮。
     */
    private String resolvePermSegment(SysMenuSaveReq menu) {
        if (MenuType.BUTTON.getCode().equals(menu.getMenuType())) {
            if (StringUtils.isNotEmpty(menu.getBtnKey())) {
                return menu.getBtnKey().trim();
            }
        }
        return menu.getPath();
    }

    /**
     * 页面和按钮的权限标识由上级路由与自身标识拼接，如 order + create → order:create。
     * 按钮同时回写 btnKey，并同步 menu_path 便于兼容旧逻辑。
     */
    private void fillPermsFromPath(SysMenuSaveReq menu) {
        String menuType = menu.getMenuType();
        if (MenuType.BUTTON.getCode().equals(menuType)) {
            String key = resolvePermSegment(menu);
            if (StringUtils.isNotEmpty(key)) {
                menu.setBtnKey(key);
                if (StringUtils.isEmpty(menu.getPath())) {
                    menu.setPath(key);
                }
            }
            menu.setPerms(getPerms(menu));
            return;
        }
        String hasPerm = menu.getHasPerm();
        if (MenuType.PAGE.getCode().equals(menuType) && StringUtils.isEmpty(hasPerm)) {
            menu.setPerms(getPerms(menu));
        }
    }

    /**
     * 新增保存菜单信息
     *
     * @param menu 菜单保存参数
     * @return 结果
     */
    @Override
    public int insertMenu(SysMenuSaveReq menu) {
        fillPermsFromPath(menu);
        return menuMapper.insertMenu(menu);
    }

    /**
     * 修改保存菜单信息
     *
     * @param menu 菜单保存参数
     * @return 结果
     */
    @Override
    public int updateMenu(SysMenuSaveReq menu) {
        if (menu.getOrderNum() == null) {
            menu.setOrderNum(0);
        }
        if (StringUtils.isEmpty(menu.getIsFrame())) {
            menu.setIsFrame("1");
        }
        fillPermsFromPath(menu);
        return menuMapper.updateMenu(menu);
    }

    /**
     * 保存菜单排序
     *
     * @param menuIds   菜单ID
     * @param orderNums 排序ID
     */
    @Override
    @Transactional
    public void updateMenuSort(String[] menuIds, String[] orderNums) {
        try {
            for (int i = 0; i < menuIds.length; i++) {
                SysMenuSaveReq menu = new SysMenuSaveReq();
                menu.setMenuId(Convert.toLong(menuIds[i]));
                menu.setOrderNum(Convert.toInt(orderNums[i]));
                menuMapper.updateMenuSort(menu);
            }
        } catch (Exception e) {
            throw new ServiceException("保存排序异常，请联系管理员");
        }
    }

    /**
     * 删除菜单管理信息
     *
     * @param menuId 菜单ID
     * @return 结果
     */
    @Override
    public int deleteMenuById(Long menuId) {
        return menuMapper.deleteMenuById(menuId);
    }

    /**
     * 校验菜单名称是否唯一
     *
     * @param menu 菜单信息
     * @return 结果
     */
    @Override
    public boolean checkMenuNameUnique(SysMenuVo menu) {
        long menuId = StringUtils.isNull(menu.getMenuId()) ? -1L : menu.getMenuId();
        SysMenuVo info = menuMapper.checkMenuNameUnique(menu.getMenuName(), menu.getParentId());
        if (StringUtils.isNotNull(info) && info.getMenuId() != menuId) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验菜单名称是否唯一
     *
     * @param menu 菜单保存参数
     * @return 结果
     */
    @Override
    public boolean checkMenuNameUnique(SysMenuSaveReq menu) {
        long menuId = StringUtils.isNull(menu.getMenuId()) ? -1L : menu.getMenuId();
        SysMenuVo info = menuMapper.checkMenuNameUnique(menu.getMenuName(), menu.getParentId());
        if (StringUtils.isNotNull(info) && info.getMenuId() != menuId) {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验路由组合是否唯一
     *
     * @param menu 菜单信息
     * @return 结果
     */
    @Override
    public boolean checkRouteConfigUnique(SysMenuVo menu) {
        String path = menu.getPath();
        String routeName = StringUtils.isEmpty(menu.getRouteName()) ? path : menu.getRouteName();
        return isRouteConfigUnique(menu.getMenuId(), menu.getParentId(), path, routeName);
    }

    private boolean isRouteConfigUnique(Long menuIdValue, Long parentId, String path, String routeName) {
        long menuId = StringUtils.isNull(menuIdValue) ? -1L : menuIdValue;
        List<SysMenuVo> sysMenuList = menuMapper.selectMenusByPathOrRouteName(path, routeName);
        for (SysMenuVo sysMenu : sysMenuList) {
            if (sysMenu.getMenuId() != menuId) {
                Long dbParentId = sysMenu.getParentId();
                String dbPath = sysMenu.getPath();
                if (StringUtils.equalsAnyIgnoreCase(path, dbPath) && parentId.longValue() == dbParentId.longValue()) {
                    log.warn("[同级路由冲突] 同级下已存在相同路由路径 '{}'，冲突菜单：{}", dbPath, sysMenu.getMenuName());
                    return UserConstants.NOT_UNIQUE;
                } else if (StringUtils.equalsAnyIgnoreCase(path, dbPath) && parentId.longValue() == MENU_ROOT_ID) {
                    log.warn("[根目录路由冲突] 根目录下路由 '{}' 必须唯一，已被菜单 '{}' 占用", path, sysMenu.getMenuName());
                    return UserConstants.NOT_UNIQUE;
                }
            }
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 校验路由组合是否唯一
     *
     * @param menu 菜单保存参数
     * @return 结果
     */
    @Override
    public boolean checkRouteConfigUnique(SysMenuSaveReq menu) {
        return isRouteConfigUnique(menu.getMenuId(), menu.getParentId(), menu.getPath(), menu.getPath());
    }

    /**
     * 按父节点组装菜单树。每一层同级统一按 order_num（再按 menu_id）排序后挂接。
     * 只有下级菜单时，先逐层补齐祖先，再组装。
     *
     * @param menus    菜单列表
     * @param parentId 父节点ID，一级菜单传 {@link #MENU_ROOT_ID}
     * @return 该父节点下的菜单树
     */
    private List<SysMenuVo> buildMenuTreeByParentId(List<SysMenuVo> menus, Long parentId) {
        List<SysMenuVo> menuList = fillAncestorMenus(menus, parentId);
        Map<Long, List<SysMenuVo>> childMenuMap = new HashMap<>();
        for (SysMenuVo menu : menuList) {
            if (menu == null || menu.getParentId() == null) {
                continue;
            }
            childMenuMap.computeIfAbsent(menu.getParentId(), parentMenuId -> new ArrayList<>()).add(menu);
        }
        // 每个 parent_id 下同级只排一次，再挂到树上；根节点直接取该 parentId 分组
        for (List<SysMenuVo> siblings : childMenuMap.values()) {
            siblings.sort(MENU_ORDER);
        }
        List<SysMenuVo> rootMenus = childMenuMap.get(parentId);
        if (rootMenus == null || rootMenus.isEmpty()) {
            return new ArrayList<>();
        }
        Set<Long> visitedMenuIds = new HashSet<>();
        for (SysMenuVo rootMenu : rootMenus) {
            attachChildMenus(childMenuMap, rootMenu, visitedMenuIds);
        }
        return rootMenus;
    }

    /**
     * 上级菜单不在当前列表中时，按 parentId 逐层查询并补齐，直到目标父节点。
     * 上级都已存在时返回原列表，不再查库。
     */
    private List<SysMenuVo> fillAncestorMenus(List<SysMenuVo> menus, Long parentId) {
        if (menus == null || menus.isEmpty()) {
            return menus == null ? new ArrayList<>() : menus;
        }
        // 保留原查询顺序，后面补上的祖先追加到末尾
        Map<Long, SysMenuVo> menuById = new LinkedHashMap<>();
        for (SysMenuVo menu : menus) {
            if (menu != null && menu.getMenuId() != null) {
                menuById.putIfAbsent(menu.getMenuId(), menu);
            }
        }
        Set<Long> missingParentIds = new LinkedHashSet<>();
        for (SysMenuVo menu : menuById.values()) {
            Long menuParentId = menu.getParentId();
            // 父节点不是目标根，且本次结果里没有它，才需要向上补。例如只查出了子页面
            if (menuParentId != null && !menuParentId.equals(parentId) && !menuById.containsKey(menuParentId)) {
                missingParentIds.add(menuParentId);
            }
        }
        // 上级都在本次结果中，直接用原列表，已能组出的树保持不变
        if (missingParentIds.isEmpty()) {
            return menus;
        }
        Set<Long> queriedMenuIds = new HashSet<>();
        int ancestorLevel = 0;
        // 一层层向上批量查，直到挂到目标父节点，或达到层级上限
        while (!missingParentIds.isEmpty() && ancestorLevel++ < MAX_MENU_LEVEL) {
            List<Long> batchIds = new ArrayList<>();
            for (Long ancestorMenuId : missingParentIds) {
                if (queriedMenuIds.add(ancestorMenuId)) {
                    batchIds.add(ancestorMenuId);
                }
            }
            Set<Long> nextParentIds = new LinkedHashSet<>();
            if (!batchIds.isEmpty()) {
                List<SysMenuVo> ancestors = menuMapper.selectMenuByIds(batchIds);
                for (SysMenuVo ancestorMenu : ancestors) {
                    if (ancestorMenu == null || ancestorMenu.getMenuId() == null
                            || menuById.containsKey(ancestorMenu.getMenuId())) {
                        continue;
                    }
                    menuById.put(ancestorMenu.getMenuId(), ancestorMenu);
                    Long ancestorParentId = ancestorMenu.getParentId();
                    if (ancestorParentId != null
                            && !ancestorParentId.equals(parentId)
                            && !menuById.containsKey(ancestorParentId)) {
                        nextParentIds.add(ancestorParentId);
                    }
                }
            }
            missingParentIds = nextParentIds;
        }
        return new ArrayList<>(menuById.values());
    }

    /**
     * 把已按父节点分组的子菜单挂到当前节点上。
     */
    private void attachChildMenus(Map<Long, List<SysMenuVo>> childMenuMap, SysMenuVo menu, Set<Long> visitedMenuIds) {
        // 没有主键或已经挂过的节点不再向下走，避免父子互相引用时死循环
        if (menu.getMenuId() == null || !visitedMenuIds.add(menu.getMenuId())) {
            return;
        }
        List<SysMenuVo> childMenus = childMenuMap.get(menu.getMenuId());
        // 叶子节点不保留空 children，接口里不会多出一个空数组
        if (childMenus == null || childMenus.isEmpty()) {
            menu.setChildren(null);
            return;
        }
        menu.setChildren(childMenus);
        for (SysMenuVo childMenu : childMenus) {
            attachChildMenus(childMenuMap, childMenu, visitedMenuIds);
        }
    }

    /**
     * 递归列表
     *
     * @param menus 菜单列表
     * @param menu  当前菜单
     */
    private void recursionFn(List<SysMenuVo> menus, SysMenuVo menu) {
        List<SysMenuVo> childMenus = getChildList(menus, menu);
        menu.setChildren(childMenus.isEmpty() ? null : childMenus);
        for (SysMenuVo childMenu : childMenus) {
            if (hasChild(menus, childMenu)) {
                recursionFn(menus, childMenu);
            } else {
                childMenu.setChildren(null);
            }
        }
    }

    /**
     * 得到子节点列表
     */
    private List<SysMenuVo> getChildList(List<SysMenuVo> menus, SysMenuVo menu) {
        List<SysMenuVo> childMenus = new ArrayList<>();
        for (SysMenuVo childMenu : menus) {
            if (childMenu.getParentId().longValue() == menu.getMenuId().longValue()) {
                childMenus.add(childMenu);
            }
        }
        return childMenus;
    }

    /**
     * 判断是否有子节点
     */
    private boolean hasChild(List<SysMenuVo> menus, SysMenuVo menu) {
        return !getChildList(menus, menu).isEmpty();
    }
}
