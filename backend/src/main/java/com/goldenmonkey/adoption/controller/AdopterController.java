package com.goldenmonkey.adoption.controller;

import com.goldenmonkey.adoption.common.Result;
import com.goldenmonkey.adoption.dto.OrderVO;
import com.goldenmonkey.adoption.service.AdopterService;
import com.goldenmonkey.adoption.service.OrderService;
import com.goldenmonkey.adoption.util.JwtUtil;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/adopter")
public class AdopterController {

    @Autowired
    private AdopterService adopterService;

    @Autowired
    private OrderService orderService;

    @Data
    public static class SendCodeRequest {
        private String email;
    }

    @Data
    public static class VerifyRequest {
        private String email;
        private String code;
    }

    @PostMapping("/send-code")
    public Result<Map<String, Object>> sendCode(@RequestBody SendCodeRequest request) {
        if (!StringUtils.hasText(request.getEmail())) {
            return Result.badRequest("请输入邮箱");
        }
        String email = request.getEmail().trim();
        String emailRegex = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
        if (!email.matches(emailRegex)) {
            return Result.badRequest("请输入有效的邮箱地址");
        }
        String code = adopterService.generateCode(email);
        Map<String, Object> data = new HashMap<>();
        data.put("code", code);
        data.put("expiresIn", 60);
        return Result.success("验证码已发送", data);
    }

    @PostMapping("/verify")
    public Result<Map<String, Object>> verify(@RequestBody VerifyRequest request) {
        if (!StringUtils.hasText(request.getEmail()) || !StringUtils.hasText(request.getCode())) {
            return Result.badRequest("参数不完整");
        }
        String email = request.getEmail().trim();
        String code = request.getCode().trim();
        if (!code.matches("\\d{6}")) {
            return Result.badRequest("验证码格式错误");
        }
        if (!adopterService.verifyCode(email, code)) {
            return Result.error(401, "验证码错误或已过期");
        }
        String adopterName = findAdopterNameByEmail(email);
        String token = JwtUtil.generateToken(email, adopterName != null ? adopterName : "");
        Map<String, Object> data = new HashMap<>();
        data.put("adopterToken", token);
        data.put("email", email);
        data.put("name", adopterName);
        return Result.success("登录成功", data);
    }

    @GetMapping("/orders")
    public Result<List<OrderVO>> getOrders(@RequestHeader(value = "Authorization", required = false) String auth) {
        JwtUtil.TokenInfo info = JwtUtil.parseToken(auth);
        if (info == null) {
            return Result.error(401, "未登录或登录已过期");
        }
        List<OrderVO> orders = orderService.getCompletedOrdersByEmail(info.getEmail().toLowerCase());
        return Result.success(orders);
    }

    private String findAdopterNameByEmail(String email) {
        List<OrderVO> orders = orderService.getCompletedOrdersByEmail(email.toLowerCase());
        if (!orders.isEmpty()) {
            return orders.get(0).getAdopterName();
        }
        return null;
    }
}
