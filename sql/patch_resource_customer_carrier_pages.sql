-- 客户/承运商：新增、修改、详情由按钮改为隐藏页面（对齐订单 create/edit/detail）
-- 保留原 menu_id 与 perms，避免 sys_role_menu 失联

UPDATE sys_menu
SET menu_name = '新增客户',
    menu_path = 'create',
    menu_type = 3,
    hidden = 1,
    keep_alive = 0,
    update_by = 'admin',
    update_time = NOW()
WHERE menu_id = 62
  AND is_del = 0;

UPDATE sys_menu
SET menu_name = '修改客户',
    menu_path = 'edit',
    menu_type = 3,
    hidden = 1,
    keep_alive = 1,
    update_by = 'admin',
    update_time = NOW()
WHERE menu_id = 63
  AND is_del = 0;

UPDATE sys_menu
SET menu_name = '客户详情',
    menu_path = 'detail',
    menu_type = 3,
    hidden = 1,
    keep_alive = 1,
    update_by = 'admin',
    update_time = NOW()
WHERE menu_id = 75
  AND is_del = 0;

UPDATE sys_menu
SET menu_name = '新增承运商',
    menu_path = 'create',
    menu_type = 3,
    hidden = 1,
    keep_alive = 0,
    update_by = 'admin',
    update_time = NOW()
WHERE menu_id = 67
  AND is_del = 0;

UPDATE sys_menu
SET menu_name = '修改承运商',
    menu_path = 'edit',
    menu_type = 3,
    hidden = 1,
    keep_alive = 1,
    update_by = 'admin',
    update_time = NOW()
WHERE menu_id = 68
  AND is_del = 0;

UPDATE sys_menu
SET menu_name = '承运商详情',
    menu_path = 'detail',
    menu_type = 3,
    hidden = 1,
    keep_alive = 1,
    update_by = 'admin',
    update_time = NOW()
WHERE menu_id = 77
  AND is_del = 0;
