package com.tms.framework.manager.factory;

import java.util.TimerTask;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.tms.common.constant.Constants;
import com.tms.common.utils.LogUtils;
import com.tms.common.utils.ServletUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.http.UserAgentUtils;
import com.tms.common.utils.ip.AddressUtils;
import com.tms.common.utils.ip.IpUtils;
import com.tms.common.utils.spring.SpringUtils;
import com.tms.system.system.domain.dto.SysLogininforSaveReq;
import com.tms.system.system.domain.dto.SysOperLogSaveReq;
import com.tms.system.system.service.ISysLogininforService;
import com.tms.system.system.service.ISysOperLogService;

/**
 * 异步工厂（产生任务用）
 * 
 * @author tms
 */
public class AsyncFactory
{
    private static final Logger sys_user_logger = LoggerFactory.getLogger("sys-user");

    /**
     * 记录登录信息
     * 
     * @param username 用户名
     * @param status 状态
     * @param message 消息
     * @param args 列表；若首个参数为 web/app 字符串，则记为客户端类型
     * @return 任务task
     */
    public static TimerTask recordLogininfor(final String username, final String status, final String message,
            final Object... args)
    {
        final String userAgent = ServletUtils.getRequest().getHeader("User-Agent");
        final String ip = IpUtils.getIpAddr();
        final String clientType = resolveClientType(args);
        final Object[] logArgs = stripClientTypeArg(args);
        return new TimerTask()
        {
            @Override
            public void run()
            {
                String address = AddressUtils.getRealAddressByIP(ip);
                StringBuilder s = new StringBuilder();
                s.append(LogUtils.getBlock(ip));
                s.append(address);
                s.append(LogUtils.getBlock(username));
                s.append(LogUtils.getBlock(status));
                s.append(LogUtils.getBlock(message));
                // 打印信息到日志
                sys_user_logger.info(s.toString(), logArgs);
                // 获取客户端操作系统
                String os = UserAgentUtils.getOperatingSystem(userAgent);
                // 获取客户端浏览器
                String browser = UserAgentUtils.getBrowser(userAgent);
                // 封装对象
                SysLogininforSaveReq logininfor = new SysLogininforSaveReq();
                logininfor.setUserName(username);
                logininfor.setIpaddr(ip);
                logininfor.setLoginLocation(address);
                logininfor.setBrowser(browser);
                logininfor.setOs(os);
                logininfor.setUserAgent(StringUtils.substring(userAgent, 0, 500));
                logininfor.setClientType(clientType);
                logininfor.setMsg(message);
                // 日志状态
                if (StringUtils.equalsAny(status, Constants.LOGIN_SUCCESS, Constants.LOGOUT, Constants.REGISTER))
                {
                    logininfor.setStatus(Constants.SUCCESS);
                }
                else if (Constants.LOGIN_FAIL.equals(status))
                {
                    logininfor.setStatus(Constants.FAIL);
                }
                // 插入数据（表缺失时不影响登录主流程）
                try
                {
                    SpringUtils.getBean(ISysLogininforService.class).insertLogininfor(logininfor);
                }
                catch (Exception e)
                {
                    sys_user_logger.warn("写入登录日志失败: {}", e.getMessage());
                }
            }
        };
    }

    private static String resolveClientType(Object... args)
    {
        if (args != null && args.length > 0 && args[0] instanceof String type
                && ("web".equalsIgnoreCase(type) || "app".equalsIgnoreCase(type)))
        {
            return type.toLowerCase();
        }
        return "web";
    }

    private static Object[] stripClientTypeArg(Object... args)
    {
        if (args == null || args.length == 0)
        {
            return args;
        }
        if (!(args[0] instanceof String type)
                || (!"web".equalsIgnoreCase(type) && !"app".equalsIgnoreCase(type)))
        {
            return args;
        }
        Object[] rest = new Object[args.length - 1];
        System.arraycopy(args, 1, rest, 0, rest.length);
        return rest;
    }

    /**
     * 操作日志记录
     */
    public static TimerTask recordOper(final SysOperLogSaveReq operLog)
    {
        return new TimerTask()
        {
            @Override
            public void run()
            {
                try
                {
                    if (StringUtils.isEmpty(operLog.getOperLocation()) && StringUtils.isNotEmpty(operLog.getOperIp()))
                    {
                        operLog.setOperLocation(AddressUtils.getRealAddressByIP(operLog.getOperIp()));
                    }
                    SpringUtils.getBean(ISysOperLogService.class).insertOperlog(operLog);
                }
                catch (Exception e)
                {
                    sys_user_logger.warn("写入操作日志失败: {}", e.getMessage(), e);
                }
            }
        };
    }
}
