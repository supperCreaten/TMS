package com.tms.framework.web.service;

import com.tms.common.constant.CacheConstants;
import com.tms.common.constant.Constants;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.core.redis.RedisCache;
import com.tms.common.core.service.ITokenService;
import com.tms.common.enums.UserStatus;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.ServletUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.http.UserAgentUtils;
import com.tms.common.utils.ip.AddressUtils;
import com.tms.common.utils.ip.IpUtils;
import com.tms.common.utils.uuid.IdUtils;
import com.tms.system.system.domain.dto.SysUserQuery;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.ISysUserService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * token验证处理
 *
 * @author tms
 */
@Component
public class TokenService implements ITokenService {
    protected static final long MILLIS_SECOND = 1000;
    private static final Logger log = LoggerFactory.getLogger(TokenService.class);
    /**
     * 剩余不足该时长时自动续期 accessToken 缓存
     */
    private static final long REFRESH_THRESHOLD_MILLIS = 5 * MILLIS_SECOND;
    private static final String CLIENT_APP = "app";
    private static final String CLIENT_WEB = "web";
    /** Web 同一账号最多同时在线设备数 */
    private static final int WEB_MAX_SESSIONS = 3;
    // 令牌自定义标识
    @Value("${token.header}")
    private String header;
    // 令牌秘钥
    @Value("${token.secret}")
    private String secret;
    // Web 管理端 accessToken 有效期（秒）
    @Value("${token.expireTime}")
    private int expireTime;
    /**
     * Web 管理端 refreshToken 有效期（天）；App 不下发 refreshToken
     */
    @Value("${token.refreshExpireDays:1}")
    private int refreshExpireDays;
    /**
     * App 司机端 accessToken 有效期（秒）：默认 24 小时
     */
    @Value("${token.appExpireTime:86400}")
    private int appExpireTime;
    @Autowired
    private RedisCache redisCache;

    @Autowired
    private ISysUserService userService;

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    /**
     * 获取用户身份信息
     *
     * @return 用户信息
     */
    public LoginUser getLoginUser(HttpServletRequest request) {
        // 获取请求携带的令牌
        String token = getToken(request);
        return getLoginUserByToken(token);
    }

    /**
     * 根据 JWT 字符串解析登录用户（WebSocket CONNECT 等无 HttpServletRequest 场景）
     *
     * @param token 原始 JWT，或带 Bearer 前缀
     * @return 登录用户；无效时返回 null
     */
    public LoginUser getLoginUserByToken(String token) {
        if (StringUtils.isEmpty(token)) {
            return null;
        }
        if (token.startsWith(Constants.TOKEN_PREFIX)) {
            token = token.substring(Constants.TOKEN_PREFIX.length());
        }
        try {
            Claims claims = parseToken(token);
            String uuid = (String) claims.get(Constants.LOGIN_USER_KEY);
            String userKey = getTokenKey(uuid);
            return redisCache.getCacheObject(userKey);
        } catch (Exception e) {
            log.error("获取用户信息异常'{}'", e.getMessage());
        }
        return null;
    }

    /**
     * 设置用户身份信息
     */
    public void setLoginUser(LoginUser loginUser) {
        if (StringUtils.isNotNull(loginUser) && StringUtils.isNotEmpty(loginUser.getToken())) {
            refreshToken(loginUser);
        }
    }

    /**
     * 删除当前设备会话（accessToken + 关联 refresh）
     */
    public void delLoginUser(String token) {
        removeAccessSession(token);
    }

    /**
     * 创建令牌。web 满 3 台仅提示拒绝；app 新登录前清掉旧会话。
     */
    public String createToken(LoginUser loginUser) {
        applyClientExpirePolicy(loginUser);
        prepareClientSessions(loginUser.getUserId(), loginUser.getClientType());

        String token = IdUtils.fastUUID();
        loginUser.setToken(token);
        setUserAgent(loginUser);
        refreshToken(loginUser);
        return createToken(buildClaims(token, loginUser));
    }

    /**
     * web：校验设备上限；app：清理历史会话。
     */
    private void prepareClientSessions(Long userId, String clientType) {
        if (userId == null) {
            return;
        }
        String type = normalizeClientType(clientType);
        List<LoginUser> sessions = listUserClientSessions(userId, type);
        if (CLIENT_WEB.equals(type)) {
            if (sessions.size() >= WEB_MAX_SESSIONS) {
                throw new ServiceException(
                        "该账号已在 " + WEB_MAX_SESSIONS + " 台设备登录，请先退出其他设备后再试");
            }
            return;
        }
        for (LoginUser old : sessions) {
            removeAccessSession(old.getToken());
        }
    }

    private List<LoginUser> listUserClientSessions(Long userId, String clientType) {
        List<LoginUser> list = new ArrayList<>();
        Set<String> keys = redisCache.scanKeys(CacheConstants.ACCESS_TOKEN_KEY + "*");
        if (keys == null || keys.isEmpty()) {
            return list;
        }
        for (String key : keys) {
            Object raw = redisCache.getCacheObject(key);
            if (!(raw instanceof LoginUser session) || !userId.equals(session.getUserId())) {
                continue;
            }
            if (clientType.equals(normalizeClientType(session.getClientType()))) {
                list.add(session);
            }
        }
        return list;
    }

    private void removeAccessSession(String accessTokenId) {
        if (StringUtils.isEmpty(accessTokenId)) {
            return;
        }
        redisCache.deleteObject(getTokenKey(accessTokenId));
        Set<String> refreshKeys = redisCache.scanKeys(CacheConstants.REFRESH_TOKEN_KEY + "*");
        if (refreshKeys == null || refreshKeys.isEmpty()) {
            return;
        }
        for (String key : refreshKeys) {
            Object raw = redisCache.getCacheObject(key);
            if (!(raw instanceof Map<?, ?> session) || session.isEmpty()) {
                continue;
            }
            Object bound = session.get("accessTokenId");
            if (bound != null && accessTokenId.equals(String.valueOf(bound))) {
                redisCache.deleteObject(key);
            }
        }
    }

    /**
     * 规范化客户端类型，并写入本会话 token 有效期（秒）
     */
    private void applyClientExpirePolicy(LoginUser loginUser) {
        String clientType = normalizeClientType(loginUser.getClientType());
        loginUser.setClientType(clientType);
        loginUser.setTokenExpireSeconds(resolveExpireSeconds(clientType));
    }

    private String normalizeClientType(String clientType) {
        return CLIENT_APP.equalsIgnoreCase(StringUtils.trim(clientType)) ? CLIENT_APP : CLIENT_WEB;
    }

    private int resolveExpireSeconds(String clientType) {
        return CLIENT_APP.equals(normalizeClientType(clientType)) ? appExpireTime : expireTime;
    }

    private int currentExpireSeconds(LoginUser loginUser) {
        if (loginUser.getTokenExpireSeconds() != null && loginUser.getTokenExpireSeconds() > 0) {
            return loginUser.getTokenExpireSeconds();
        }
        return resolveExpireSeconds(loginUser.getClientType());
    }

    /**
     * 验证令牌有效期，剩余不足阈值时自动刷新缓存
     *
     * @param loginUser 登录信息
     * @return 令牌
     */
    public void verifyToken(LoginUser loginUser) {
        long expireTime = loginUser.getExpireTime();
        long currentTime = System.currentTimeMillis();
        if (expireTime - currentTime <= REFRESH_THRESHOLD_MILLIS) {
            refreshToken(loginUser);
        }
    }

    /**
     * 刷新令牌有效期
     *
     * @param loginUser 登录信息
     */
    public void refreshToken(LoginUser loginUser) {
        int ttlSeconds = currentExpireSeconds(loginUser);
        loginUser.setTokenExpireSeconds(ttlSeconds);
        loginUser.setLoginTime(System.currentTimeMillis());
        loginUser.setExpireTime(loginUser.getLoginTime() + ttlSeconds * MILLIS_SECOND);
        // 会话不缓存头像 Base64（历史会话可能仍带大字段）
        if (loginUser.getUser() instanceof SysUserVo user) {
            user.setAvatar(null);
            user.setFullAvatar(null);
        }
        String userKey = getTokenKey(loginUser.getToken());
        redisCache.setCacheObject(userKey, loginUser, ttlSeconds, TimeUnit.SECONDS);
    }

    /**
     * 设置用户代理信息
     *
     * @param loginUser 登录信息
     */
    public void setUserAgent(LoginUser loginUser) {
        String userAgent = ServletUtils.getRequest().getHeader("User-Agent");
        String ip = IpUtils.getIpAddr();
        loginUser.setIpaddr(ip);
        loginUser.setLoginLocation(AddressUtils.getRealAddressByIP(ip));
        // 不用 YAUAA：首次加载规则要数秒到十几秒，会顶满前端 5 秒超时
        loginUser.setBrowser(UserAgentUtils.getBrowserFast(userAgent));
        loginUser.setOs(UserAgentUtils.getOperatingSystemFast(userAgent));
    }

    /**
     * 组装 JWT 声明：会话标识、用户名、所属公司
     */
    private Map<String, Object> buildClaims(String uuid, LoginUser loginUser) {
        Map<String, Object> claims = new HashMap<>();
        claims.put(Constants.LOGIN_USER_KEY, uuid);
        claims.put(Constants.JWT_USERNAME, loginUser.getUsername());
        if (loginUser.getUser() != null && loginUser.getUser().getCompanyId() != null) {
            claims.put(Constants.JWT_ORG_ID, loginUser.getUser().getCompanyId());
        }
        return claims;
    }

    /**
     * 从数据声明生成令牌
     *
     * @param claims 数据声明
     * @return 令牌
     */
    private String createToken(Map<String, Object> claims) {
        String token = Jwts.builder()
                .setClaims(claims)
                .signWith(SignatureAlgorithm.HS512, secret).compact();
        return token;
    }

    /**
     * 从令牌中获取数据声明
     *
     * @param token 令牌
     * @return 数据声明
     */
    private Claims parseToken(String token) {
        return Jwts.parser()
                .setSigningKey(secret)
                .parseClaimsJws(token)
                .getBody();
    }

    /**
     * 从令牌中获取用户名
     *
     * @param token 令牌
     * @return 用户名
     */
    public String getUsernameFromToken(String token) {
        Claims claims = parseToken(token);
        return claims.getSubject();
    }

    /**
     * 获取请求token
     *
     * @param request
     * @return token
     */
    private String getToken(HttpServletRequest request) {
        String token = request.getHeader(header);
        if (StringUtils.isNotEmpty(token) && token.startsWith(Constants.TOKEN_PREFIX)) {
            token = token.replace(Constants.TOKEN_PREFIX, "");
        }
        return token;
    }

    private String getTokenKey(String uuid) {
        return CacheConstants.ACCESS_TOKEN_KEY + uuid;
    }

    /**
     * 创建 refreshToken 并写入 HttpOnly Cookie
     */
    @Override
    public String createRefreshToken(LoginUser loginUser, HttpServletResponse response) {
        String account = loginUser.getUsername();
        // 与 accessToken 相同：先生成 uuid 缓存会话，再签发 JWT
        String uuid = IdUtils.fastUUID();
        String clientType = normalizeClientType(loginUser.getClientType());
        int ttlSeconds = refreshExpireDays * 24 * 60 * 60;

        Map<String, String> session = new HashMap<>(4);
        session.put("account", account);
        session.put("accessTokenId", loginUser.getToken());
        session.put("clientType", clientType);
        redisCache.setCacheObject(CacheConstants.REFRESH_TOKEN_KEY + uuid, session, ttlSeconds, TimeUnit.SECONDS);

        String refreshToken = createToken(buildClaims(uuid, loginUser));

        Cookie cookie = new Cookie("refreshToken", refreshToken);
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(ttlSeconds);
        cookie.setSecure(false);
        response.addCookie(cookie);
        return refreshToken;
    }

    /**
     * 使用 refreshToken 换取新的 accessToken
     */
    @Override
    public String refreshAccessToken(String refreshToken) {
        String uuid = parseRefreshTokenUuid(refreshToken);
        if (StringUtils.isEmpty(uuid)) {
            throw new ServiceException("Refresh token expired", 401);
        }
        String refreshKey = CacheConstants.REFRESH_TOKEN_KEY + uuid;
        Map<String, String> session = redisCache.getCacheObject(refreshKey);
        if (session == null || session.isEmpty()) {
            throw new ServiceException("Refresh token expired", 401);
        }

        String accessTokenId = session.get("accessTokenId");
        LoginUser loginUser = StringUtils.isNotEmpty(accessTokenId)
                ? redisCache.getCacheObject(getTokenKey(accessTokenId))
                : null;

        if (loginUser != null) {
            // access 会话仍在：续期并签发同 uuid 的新 JWT
            if (StringUtils.isEmpty(loginUser.getClientType())) {
                loginUser.setClientType(session.get("clientType"));
            }
            refreshToken(loginUser);
            return createToken(buildClaims(loginUser.getToken(), loginUser));
        }

        // access 已过期：凭 refresh 会话中的 account 重建 LoginUser，签发新 accessToken
        LoginUser rebuilt = rebuildLoginUser(session.get("account"));
        rebuilt.setClientType(session.get("clientType"));
        String accessJwt = createToken(rebuilt);
        session.put("accessTokenId", rebuilt.getToken());
        session.put("clientType", normalizeClientType(rebuilt.getClientType()));
        bindRefreshSession(refreshKey, session);
        return accessJwt;
    }

    /**
     * 按账号重建登录用户（不走密码校验，供 refresh 换票）
     */
    private LoginUser rebuildLoginUser(String account) {
        if (StringUtils.isEmpty(account)) {
            throw new ServiceException("Refresh token expired", 401);
        }
        SysUserQuery query = new SysUserQuery();
        query.setAccount(account);
        SysUserVo user = userService.selectUserForAuth(query);
        if (user == null) {
            throw new ServiceException("Refresh token expired", 401);
        }
        if (UserStatus.DELETED.getCode().equals(user.getDelFlag())) {
            throw new ServiceException("Refresh token expired", 401);
        }
        if (UserStatus.DISABLE.getCode().equals(user.getStatus())) {
            throw new ServiceException("账号已停用", 401);
        }
        return userDetailsService.createLoginUser(user);
    }

    /**
     * 更新 refresh 会话并尽量保留剩余 TTL
     */
    private void bindRefreshSession(String refreshKey, Map<String, String> session) {
        long ttl = redisCache.getExpire(refreshKey);
        int ttlSeconds = ttl > 0 ? (int) ttl : refreshExpireDays * 24 * 60 * 60;
        redisCache.setCacheObject(refreshKey, session, ttlSeconds, TimeUnit.SECONDS);
    }

    /**
     * 注销时清除 refresh 会话及 Cookie
     */
    @Override
    public void clearRefreshToken(String account, String refreshToken, HttpServletResponse response) {
        if (StringUtils.isNotEmpty(refreshToken)) {
            String uuid = parseRefreshTokenUuid(refreshToken);
            if (StringUtils.isNotEmpty(uuid)) {
                redisCache.deleteObject(CacheConstants.REFRESH_TOKEN_KEY + uuid);
            }
        }
        Cookie cookie = new Cookie("refreshToken", "");
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(0);
        response.addCookie(cookie);
    }

    /**
     * 解析 refreshToken JWT，取出与 accessToken 相同结构的 login_user_key（uuid）
     */
    private String parseRefreshTokenUuid(String refreshToken) {
        if (StringUtils.isEmpty(refreshToken)) {
            return null;
        }
        try {
            Claims claims = parseToken(refreshToken);
            return (String) claims.get(Constants.LOGIN_USER_KEY);
        } catch (Exception e) {
            log.error("解析 refreshToken 异常'{}'", e.getMessage());
            return null;
        }
    }
}
