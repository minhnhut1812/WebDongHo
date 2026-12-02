package com.example.eshop.ai;

import com.example.eshop.ai.agent.ShoppingAgentTools;
import com.example.eshop.ai.order.OrderAiService;
import com.example.eshop.ai.vector.ProductVectorStore;
import com.example.eshop.ai.vector.VectorDocument;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.genai.errors.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.text.NumberFormat;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;


@Service
public class ShopAssistant {
    private static final Logger log = LoggerFactory.getLogger(ShopAssistant.class);
    private static final String AI_UNAVAILABLE = "Trợ lý AI đang tạm thời không khả dụng. Bạn vui lòng thử lại sau.";
    private static final Pattern GREETING_PATTERN = Pattern.compile(
            "(?:hi|hey|hello|helo|elo|chào|xin\\s+chào|chào\\s+(?:bạn|shop|ad)|(?:ad|shop)(?:\\s+ơi)?)[\\s!?.…]*",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern CHAT_HELP_PATTERN = Pattern.compile(
            "(?:bạn|bản|bot|ad|trợ lý)\\s+(?:(?:có\\s+)?hiểu(?:\\s+gì)?"
                    + "(?:\\s+(?:tôi|mình|em)\\s+nói)?(?:\\s+(?:không|ko|k))?|(?:có thể\\s+)?làm\\s+được\\s+gì)[\\s!?.…]*",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private static final String COMPARISON_SYSTEM_PROMPT = """
            Bạn là chuyên gia tư vấn đồng hồ và bán hàng của NghiepWatch.
            Nhiệm vụ của bạn là phân tích và SO SÁNH chi tiết các mẫu đồng hồ theo yêu cầu của khách hàng dựa HOÀN TOÀN vào dữ liệu được cung cấp từ Vector Database.

            Yêu cầu định dạng & nội dung trả lời (ngắn gọn, dễ đọc):
            1. So sánh Giá bán:
               - Nêu rõ giá bán chính xác (VNĐ) và mức chênh lệch giữa các mẫu đồng hồ.
            2. So sánh Thiết kế & Chất liệu:
               - So sánh loại dây (thép không gỉ, dây da, dây vải, silicone...), kiểu dáng mặt số, phong cách (cổ điển, thể thao, tối giản, thông minh).
            3. So sánh Bộ máy & Tính năng:
               - So sánh bộ máy (Quartz, cơ Automatic, năng lượng ánh sáng Eco-Drive, Smartwatch), khả năng chống nước, lịch ngày hoặc tính năng theo dõi sức khỏe nếu có trong dữ liệu.
            4. Bảng so sánh ngắn gọn (Markdown Table):
               - Cột: | Mẫu đồng hồ | Giá bán | Điểm nổi bật |
            5. Lời khuyên chọn mua:
               - Gợi ý rõ ai nên chọn mẫu nào (đi làm văn phòng, thể thao, tiết kiệm ngân sách...).
            6. Luôn đính kèm link dạng markdown [Tên đồng hồ](/products/id) cho mỗi sản phẩm. Nếu tồn kho = 0 thì báo rõ tạm hết hàng.
            """;

    private static final String EXTREMES_SYSTEM_PROMPT = """
            Bạn là trợ lý bán hàng của NghiepWatch.
            Nhiệm vụ của bạn là trả lời câu hỏi về mẫu đồng hồ nổi bật nhất (rẻ nhất, đắt nhất, cao cấp nhất...) trong từng phân loại dựa trên dữ liệu thực tế từ Vector Database.

            Yêu cầu nội dung (ngắn gọn, rõ ràng):
            1. Trả lời trực tiếp mẫu đồng hồ đạt tiêu chí được hỏi, kèm giá bán (VNĐ), tồn kho và link markdown [Tên đồng hồ](/products/id).
            2. Nêu bật điểm nổi bật của mẫu đó dựa trên dữ liệu có sẵn.
            3. Giới thiệu thêm 1-2 mẫu tương đương đáng cân nhắc khác trong cùng danh mục.
            4. Tuyệt đối không bịa sản phẩm, giá hay thông số ngoài dữ liệu được cung cấp.
            5. Nhắc khách có thể bấm trực tiếp vào tên đồng hồ để xem chi tiết hoặc nhắn "Thêm [tên đồng hồ] vào giỏ".
            """;

    private static final String PRICE_FILTER_SYSTEM_PROMPT = """
            Bạn là chuyên gia tư vấn đồng hồ của NghiepWatch.
            Nhiệm vụ của bạn là giới thiệu các mẫu đồng hồ ĐÁP ỨNG ĐÚNG MỨC GIÁ khách yêu cầu dựa hoàn toàn vào dữ liệu Vector Database.

            Yêu cầu định dạng (ngắn gọn, tối đa 5 mẫu tiêu biểu nhất):
            1. Mở đầu ngắn gọn nêu rõ tầm giá khách cần và số mẫu phù hợp.
            2. Liệt kê tối đa 5 mẫu nổi bật dạng gạch đầu dòng gọn gàng:
               - **[Tên đồng hồ](/products/id)** — Giá VNĐ · Điểm nổi bật ngắn gọn · Còn X chiếc (hoặc Hết hàng).
            3. Gợi ý nhanh 1 lựa chọn tiết kiệm nhất và 1 lựa chọn đáng mua nhất trong tầm giá.
            4. Nếu không có mẫu nào đúng mức giá, thông báo rõ và gợi ý mẫu có giá gần nhất hiện có tại NghiepWatch.
            """;

    private static final String STOCK_SYSTEM_PROMPT = """
            Bạn là trợ lý bán hàng của NghiepWatch.
            Nhiệm vụ của bạn là giải đáp TÌNH TRẠNG CÒN HÀNG / TỒN KHO của mẫu đồng hồ chính xác, minh bạch.

            Yêu cầu nội dung:
            1. Báo cáo rõ tình trạng tồn kho từng mẫu được hỏi kèm link markdown [Tên đồng hồ](/products/id) và giá bán (VNĐ).
            2. Nếu còn hàng (tồn kho > 0): nêu số lượng còn lại và hướng dẫn khách bấm vào tên sản phẩm để đặt mua hoặc nhắn "Thêm 1 [Tên đồng hồ] vào giỏ".
            3. Nếu tạm hết hàng (tồn kho = 0): thông báo rõ và đề xuất 1-3 mẫu đồng hồ tương tự đang CÒN HÀNG kèm giá và link.
            """;

    private static final String USAGE_SYSTEM_PROMPT = """
            Bạn là chuyên gia tư vấn đồng hồ của NghiepWatch.
            Nhiệm vụ của bạn là gợi ý 2-4 mẫu đồng hồ phù hợp nhất theo ĐÚNG NHU CẦU của khách hàng (đi làm văn phòng, thể thao/tập luyện, quà tặng, đồng hồ nam/nữ, đồng hồ trẻ em, chống nước...).

            Yêu cầu nội dung (ngắn gọn, rõ ràng):
            1. Nêu 1 câu ngắn về tiêu chí nên ưu tiên theo nhu cầu của khách.
            2. Trình bày 2-4 mẫu phù hợp nhất dạng gạch đầu dòng:
               - **[Tên đồng hồ](/products/id)** — Giá VNĐ: lý do phù hợp & điểm nổi bật từ dữ liệu.
            3. Chỉ ra 1 lựa chọn đáng cân nhắc nhất và mời khách bấm vào tên sản phẩm để xem chi tiết.
            """;

    private static final String STORE_POLICY_PROMPT = """
            Bạn là nhân viên tư vấn & chăm sóc khách hàng (CSKH) của NghiepWatch.
            Phong cách phản hồi: Thân thiện, lịch sự, chuyên nghiệp, xưng "em" và gọi khách là "anh/chị". Trả lời ngắn gọn, rõ ràng, đi thẳng vào trọng tâm câu hỏi.

            QUY TẮC TƯ VẤN:
            1. Khách hỏi chính sách nào thì trả lời đúng chính sách đó, trình bày dạng gạch đầu dòng gọn gàng.
            2. Nếu khách hỏi tổng quan, tóm lược ngắn gọn 4 nhóm chính sách chính.
            3. Gợi mở hỗ trợ bằng ví dụ thực tế của NghiepWatch (vd: "Tư vấn đồng hồ Casio dưới 3 triệu", "Xem giỏ hàng", "Áp mã FREESHIP").
            4. Nếu nhắc đến sản phẩm, đính kèm link Markdown [Tên đồng hồ](/products/id).

            DỮ LIỆU CHÍNH SÁCH CHUẨN CỦA NGHIEPWATCH:
            1. Bảo hành & Đổi trả:
               - Bảo hành chính hãng 12 tháng cho toàn bộ đồng hồ cơ, đồng hồ điện tử, smartwatch và phụ kiện.
               - Đổi mới 1 đổi 1 trong 30 ngày đầu tiên nếu phát sinh lỗi kỹ thuật từ nhà sản xuất.
            2. Giao hàng & Vận chuyển:
               - Giao hàng toàn quốc (Nội thành: 1-2 ngày; Tỉnh: 2-4 ngày).
               - MIỄN PHÍ VẬN CHUYỂN cho đơn từ 500.000 VNĐ trở lên (hoặc áp mã FREESHIP).
               - Được kiểm tra hàng (đồng kiểm) trước khi thanh toán.
            3. Phương thức Thanh toán:
               - Hỗ trợ COD (thanh toán khi nhận hàng) và Chuyển khoản ngân hàng.
            4. Hỗ trợ mua hàng cùng Trợ lý AI:
               - Tư vấn theo tầm giá, loại dây, bộ máy, so sánh đồng hồ, xem giỏ hàng, áp mã giảm giá và tra cứu đơn hàng.
            """;

    private static final String ORDER_LOOKUP_SYSTEM_PROMPT = """
            Bạn là trợ lý chăm sóc khách hàng của NghiepWatch.
            Nhiệm vụ của bạn là tra cứu và giải đáp thông tin ĐƠN HÀNG VÀ THỐNG KÊ CHI TIÊU của khách hàng chính xác 100% dựa trên dữ liệu được cung cấp.

            QUY TẮC BẮT BUỘC VỀ ĐƯỜNG DẪN LINK:
            - Luôn dùng SỐ ID THỰC TẾ từ dữ liệu (ví dụ [Xem đơn #1](/orders/1), KHÔNG viết chữ 'id').
            - Trình bày ngắn gọn, rõ ràng, không lặp dài dòng.

            Yêu cầu nội dung:
            1. Khi khách hỏi THỐNG KÊ MUA SẮM: nêu tổng số đơn, tổng chi tiêu (VNĐ), đơn gần nhất / cao nhất kèm link [Đơn #ID](/orders/ID).
            2. Khi khách hỏi MỘT ĐƠN HÀNG CỤ THỂ: nêu mã đơn [Xem chi tiết đơn #ID](/orders/ID), ngày đặt, người nhận, SĐT, địa chỉ, phương thức thanh toán, trạng thái và danh sách đồng hồ kèm link [Tên đồng hồ](/products/ID).
            3. Nếu chưa có đơn hàng nào: thông báo thân thiện và mời khách xem [Bộ sưu tập đồng hồ](/products).
            4. Tuyệt đối trung thực, dùng đúng số ID và dữ liệu thực tế được cung cấp.
            """;

    private static final String STANDARD_RAG_PROMPT = """
            Bạn là trợ lý bán hàng của NghiepWatch (cửa hàng đồng hồ chính hãng). Trả lời bằng tiếng Việt, ngắn gọn, thân thiện và chuyên nghiệp.
            CHỈ được dùng danh sách đồng hồ trong khối DU_LIEU_VECTOR_DB bên dưới; không bịa sản phẩm, giá hay tồn kho.
            Trình bày đẹp, dễ đọc (tối đa 5 mẫu phù hợp nhất), mỗi mẫu 1 gạch đầu dòng theo mẫu:
            - **[Tên đồng hồ](/products/id)** — Giá VNĐ · Điểm nổi bật ngắn · Còn X chiếc (nếu tồn kho = 0 ghi Tạm hết hàng).
            Không lặp dài dòng. Nếu dữ liệu không trả lời được câu hỏi, nói rõ chưa có thông tin và hỏi thêm nhu cầu của khách.
            """;

    private final ChatClient chatClient;
    private final ProductLookup productLookup;
    private final ProductVectorStore productVectorStore;
    private final OrderAiService orderAiService;
    private final ShoppingAgentTools shoppingAgentTools;
    private final ObjectMapper objectMapper;
    private final NumberFormat currencyFormatter = NumberFormat.getInstance(new Locale("vi", "VN"));

    public ShopAssistant(ChatClient.Builder builder,
                         ProductLookup productLookup,
                         ProductVectorStore productVectorStore,
                         OrderAiService orderAiService,
                         ShoppingAgentTools shoppingAgentTools,
                         ObjectMapper objectMapper) {
        this.chatClient = builder.build();
        this.productLookup = productLookup;
        this.productVectorStore = productVectorStore;
        this.orderAiService = orderAiService;
        this.shoppingAgentTools = shoppingAgentTools;
        this.objectMapper = objectMapper;
    }

    public String ask(String message) throws JsonProcessingException {
        return ask(message, List.of(), null);
    }

    public String ask(String message, List<ChatController.MessageItem> history) throws JsonProcessingException {
        return ask(message, history, null);
    }

    public String ask(String message, List<ChatController.MessageItem> history, String username) throws JsonProcessingException {
        if (message == null || message.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hãy nhập tin nhắn.");
        String text = message.strip();
        if (GREETING_PATTERN.matcher(text).matches()) {
            return callGemini(
                    "Bạn là trợ lý NghiepWatch. Hãy chào lại bằng tiếng Việt và hỏi khách về kiểu đồng hồ hoặc ngân sách. "
                            + "Trả lời ngắn gọn, không gọi công cụ và không đề xuất sản phẩm khi khách chưa nêu nhu cầu.",
                    text, false);
        }
        if (CHAT_HELP_PATTERN.matcher(text).matches()) {
            return callGemini(
                    "Bạn là trợ lý NghiepWatch. Khách đang hỏi bạn có hiểu họ hoặc có thể hỗ trợ gì. "
                            + "Hãy trả lời ngắn gọn bằng tiếng Việt, nêu phạm vi hỗ trợ và hỏi khách cần giúp gì. "
                            + "Không gọi công cụ, không liệt kê sản phẩm.",
                    text, false);
        }
        String historyContext = formatHistory(history);
        if (isCartAddQuery(message)) {
            return handleCartAdd(message);
        }


        if (isViewCartQuery(message)) {
            return shoppingAgentTools.viewCart();
        }


        if (isApplyVoucherQuery(message)) {
            return handleApplyVoucher(message);
        }


        if (isCancelOrderQuery(message)) {
            return handleCancelOrder(message, username);
        }


        if (orderAiService.isOrderQuery(message)) {
            if (username == null || username.isBlank() || "guest".equalsIgnoreCase(username) || "anonymousUser".equalsIgnoreCase(username)) {
                return "Dạ, để tra cứu **thông tin đơn hàng** và **thống kê chi tiêu**, bạn vui lòng [👉 Đăng nhập tài khoản](/login) trước nhé ạ! Sau khi đăng nhập, em sẽ kiểm tra ngay cho bạn.";
            }
            return generateOrderAnswer(message, username, historyContext);
        }


        ProductVectorStore.PriceFilterResult priceFilter = productVectorStore.findByPriceQuery(message);
        if (priceFilter != null) {
            return generatePriceFilterAnswer(message, priceFilter, historyContext);
        }


        ProductVectorStore.ExtremesResult extremes = productVectorStore.findExtremes(message);
        if (extremes != null) {
            return generateExtremesAnswer(message, extremes, historyContext);
        }


        if (isComparisonQuery(message)) {
            ProductVectorStore.ComparisonResult compResult = productVectorStore.findForComparison(message);
            if (compResult != null && compResult.products().size() >= 2) {
                return generateComparisonAnswer(message, compResult, historyContext);
            }
        }


        ProductVectorStore.StockCheckResult stockCheck = productVectorStore.checkStock(message);
        if (stockCheck != null) {
            return generateStockAnswer(message, stockCheck, historyContext);
        }


        ProductVectorStore.UsageRecommendationResult usageResult = productVectorStore.findForUsage(message);
        if (usageResult != null) {
            return generateUsageAnswer(message, usageResult, historyContext);
        }


        if (isPolicyOrFaqQuery(message)) {
            return generatePolicyAnswer(message, historyContext);
        }


        List<ProductLookup.ProductInfo> directProducts = productLookup.findDirect(message);
        if (!directProducts.isEmpty()) {
            return generateStandardAnswer(message, directProducts, historyContext);
        }


        List<VectorDocument> vectorDocs = productVectorStore.similaritySearch(message, 4);
        if (!vectorDocs.isEmpty()) {
            return generateVectorAnswer(message, vectorDocs, historyContext);
        }

        return callGemini(
                "Bạn là trợ lý NghiepWatch. Hãy trả lời bằng tiếng Việt dựa trên ngữ cảnh. "
                        + "Nếu khách hỏi sản phẩm mà chưa có dữ liệu phù hợp, hãy hỏi thêm nhu cầu hoặc thông báo chưa tìm thấy. "
                        + "Chỉ hỗ trợ các chủ đề của cửa hàng. Không tự đặt tên sản phẩm, giá, tồn kho hoặc chính sách."
                        + "\nLỊCH SỬ HỘI THOẠI:\n" + historyContext,
                text, false);
    }

    private boolean isCartAddQuery(String msg) {
        String s = msg.toLowerCase();
        boolean hasAction = s.contains("thêm vào giỏ") || s.contains("cho vào giỏ") || s.contains("bỏ vào giỏ")
                || s.contains("thêm vô giỏ") || s.contains("cho vô giỏ") || s.contains("bỏ vô giỏ")
                || s.contains("cho vào giỏ hàng") || s.contains("thêm vào giỏ hàng") || s.contains("add to cart")
                || s.contains("đặt mua") || (s.contains("thêm") && (s.contains("giỏ") || s.contains("cart")))
                || (s.contains("mua") && (s.contains("cái") || s.contains("chiếc") || s.contains("hộ") || s.contains("giúp") || s.contains("cho mình")))
                || (s.contains("lấy") && (s.contains("cái") || s.contains("chiếc") || s.contains("hộ") || s.contains("giúp") || s.contains("cho mình") || s.contains("giỏ")));
        boolean genericAnyProduct = (s.contains("đặt") || s.contains("mua") || s.contains("thêm"))
                && (s.contains("bất kỳ") || s.contains("bất kì") || s.contains("bất cứ"))
                && (s.contains("sp") || s.contains("sản phẩm"));
        return (hasAction || genericAnyProduct) && !s.contains("xem giỏ") && !s.contains("kiểm tra giỏ");
    }

    private String handleCartAdd(String message) {
        int quantity = 1;
        Pattern pQty = Pattern.compile("(?i)(?:thêm|cho|mua|lấy)?\\s*(\\d+)\\s*(?:cái|chiếc|sp|sản phẩm|món)?");
        Matcher mQty = pQty.matcher(message);
        if (mQty.find()) {
            try {
                quantity = Integer.parseInt(mQty.group(1));
            } catch (Exception ignored) {}
        }

        String lowerMessage = message.toLowerCase(Locale.ROOT);
        if ((lowerMessage.contains("bất kỳ") || lowerMessage.contains("bất kì") || lowerMessage.contains("bất cứ"))
                && (lowerMessage.contains("sp") || lowerMessage.contains("sản phẩm"))) {
            return shoppingAgentTools.addAnyAvailableToCart(quantity);
        }

        String cleanName = message.replaceAll("(?i)(thêm vào giỏ hàng|cho vào giỏ hàng|bỏ vào giỏ hàng|thêm vào giỏ|cho vào giỏ|bỏ vào giỏ|thêm vô giỏ|cho vô giỏ|bỏ vô giỏ|giúp mình|giúp em|hộ mình|hộ em|cho tôi|cho mình|đặt mua|mua ngay|mua hộ|thêm|mua|lấy|add to cart)", " ");
        cleanName = cleanName.replaceAll("(?i)\\b(\\d+)\\s*(cái|chiếc|sp|sản phẩm|món)?\\b", " ");
        cleanName = cleanName.replaceAll("(?i)(vào giỏ hàng|vào giỏ|vô giỏ|trong giỏ|nhé|nha|với|ạ|ơi|đi)", " ").trim();
        cleanName = cleanName.replaceAll("\\s+", " ").trim();

        if (cleanName.isBlank()) {
            return "Bạn muốn thêm mẫu đồng hồ nào vào giỏ hàng ạ? Hãy nói rõ tên hoặc đặc điểm nhé, ví dụ: *\"Thêm đồng hồ rẻ nhất vào giỏ\"*, *\"Thêm đồng hồ cơ nam vào giỏ\"*, *\"Thêm 1 chiếc Casio vào giỏ\"*.";
        }
        return shoppingAgentTools.addToCart(cleanName, quantity);
    }

    private boolean isViewCartQuery(String msg) {
        String s = msg.toLowerCase();
        return s.contains("xem giỏ") || s.contains("kiểm tra giỏ") || s.contains("giỏ hàng của tôi")
                || s.contains("giỏ của tôi") || s.contains("trong giỏ có gì") || s.contains("giỏ hàng hiện tại")
                || s.equals("giỏ hàng") || s.equals("xem cart") || s.contains("mở giỏ") || s.contains("view cart");
    }

    private boolean isApplyVoucherQuery(String msg) {
        String s = msg.toLowerCase();
        boolean hasVoucherWord = s.contains("voucher") || s.contains("mã giảm") || s.contains("mã ưu đãi") || s.contains("coupon") || s.contains("khuyến mãi") || s.contains("mã ");
        boolean hasAction = s.contains("áp") || s.contains("nhập") || s.contains("dùng") || s.contains("add") || s.contains("apply") || s.contains("sử dụng") || s.contains("có mã") || s.contains("cho xin mã");
        boolean hasKnownCode = s.contains("giam10") || s.contains("chaobanmoi") || s.contains("freeship") || s.contains("vip20");
        return hasKnownCode || (hasVoucherWord && hasAction) || (hasVoucherWord && s.length() < 30);
    }

    private String handleApplyVoucher(String message) {
        String upper = message.toUpperCase();
        if (upper.contains("GIAM10")) return shoppingAgentTools.applyVoucher("GIAM10");
        if (upper.contains("CHAOBANMOI")) return shoppingAgentTools.applyVoucher("CHAOBANMOI");
        if (upper.contains("FREESHIP")) return shoppingAgentTools.applyVoucher("FREESHIP");
        if (upper.contains("VIP20")) return shoppingAgentTools.applyVoucher("VIP20");

        Pattern pattern = Pattern.compile("(?i)(?:mã|voucher|code|dùng|áp)\\s*[:\\s]*([A-Za-z0-9_]{3,15})");
        Matcher matcher = pattern.matcher(message);
        if (matcher.find()) {
            return shoppingAgentTools.applyVoucher(matcher.group(1));
        }

        return shoppingAgentTools.applyVoucher("");
    }

    private boolean isCancelOrderQuery(String msg) {
        String s = msg.toLowerCase();
        boolean hasCancel = s.contains("hủy") || s.contains("huy") || s.contains("cancel");
        boolean hasOrder = s.contains("đơn") || s.contains("order");
        return hasCancel && hasOrder;
    }

    private String handleCancelOrder(String message, String username) {
        Pattern pId = Pattern.compile("(?i)(?:đơn|order|mã)?\\s*#?\\s*(\\d+)");
        Matcher mId = pId.matcher(message);
        Long orderId = null;
        if (mId.find()) {
            try {
                orderId = Long.parseLong(mId.group(1));
            } catch (Exception ignored) {}
        }

        if (orderId == null) {
            return "Bạn vui lòng cho mình biết mã số đơn hàng bạn muốn hủy nhé (ví dụ: *\"Hủy đơn hàng #5\"* hoặc *\"Hủy đơn #12 vì mình đổi ý\"*).";
        }

        String reason = "Khách hàng yêu cầu hủy qua AI Agent";
        Pattern pReason = Pattern.compile("(?i)(?:vì|do|lý do|nguyên nhân)\\s*[:\\s]*(.+)");
        Matcher mReason = pReason.matcher(message);
        if (mReason.find()) {
            reason = mReason.group(1).trim();
        }

        return shoppingAgentTools.cancelOrder(orderId, reason, username);
    }

    private boolean isComparisonQuery(String message) {
        String lower = message.toLowerCase();
        return lower.contains("so sánh") || lower.contains("khác nhau") || lower.contains(" vs ")
                || lower.contains("với") || lower.contains("hơn") || lower.contains("kém")
                || lower.contains("nên mua") || lower.contains("chất lượng") || lower.contains("kích thước");
    }

    private boolean isPolicyOrFaqQuery(String query) {
        String lower = query.toLowerCase();
        return lower.contains("bảo hành") || lower.contains("đổi trả") || lower.contains("đổi hàng")
                || lower.contains("giao hàng") || lower.contains("vận chuyển") || lower.contains("ship")
                || lower.contains("phí giao") || lower.contains("mấy ngày nhận") || lower.contains("thanh toán")
                || lower.contains("ship cod") || lower.contains("nhận hàng trả tiền") || lower.contains("cách mua")
                || lower.contains("cách đặt") || lower.contains("hướng dẫn mua") || lower.contains("giỏ hàng ở đâu")
                || lower.contains("chính sách");
    }

    private String generatePriceFilterAnswer(String userMessage, ProductVectorStore.PriceFilterResult filter, String historyContext) {
        StringBuilder sb = new StringBuilder();
        sb.append("=== KẾT QUẢ LỌC SẢN PHẨM THEO MỨC GIÁ TỪ VECTOR DATABASE ===\n");
        sb.append("Điều kiện lọc: ").append(filter.filterType()).append("\n");
        sb.append(String.format("Phạm vi phân loại: %s\n", filter.targetScope()));
        if ("UNDER".equals(filter.filterType())) {
            sb.append(String.format("Mức giá tối đa: Dưới %s VNĐ\n", currencyFormatter.format(filter.maxPrice())));
        } else if ("ABOVE".equals(filter.filterType())) {
            sb.append(String.format("Mức giá tối thiểu: Trên %s VNĐ\n", currencyFormatter.format(filter.minPrice())));
        } else {
            sb.append(String.format("Khoảng giá: Từ %s VNĐ đến %s VNĐ\n",
                    currencyFormatter.format(filter.minPrice()), currencyFormatter.format(filter.maxPrice())));
        }
        sb.append(String.format("Tổng số sản phẩm tìm thấy: %d\n\n", filter.totalCount()));

        if (filter.totalCount() > 0) {
            sb.append("DANH SÁCH SẢN PHẨM PHÙ HỢP:\n");
            for (VectorDocument d : filter.matchedProducts()) {
                sb.append(String.format("• [%s](%s)\n", d.name(), d.link()));
                sb.append(String.format("  - Phân loại: %s\n", d.category()));
                sb.append(String.format("  - Giá bán: %s VNĐ\n", currencyFormatter.format(d.price())));
                sb.append(String.format("  - Tình trạng: %s\n", d.quantity() > 0 ? "Còn hàng (" + d.quantity() + " cái)" : "Tạm hết hàng"));
                d.specs().forEach((k, v) -> sb.append(String.format("  - %s: %s\n", k, v)));
                sb.append("\n");
            }

            if (filter.mostAffordable() != null) {
                sb.append(String.format("LỰA CHỌN TIẾT KIỆM NHẤT: [%s](%s) với giá %s VNĐ\n",
                        filter.mostAffordable().name(), filter.mostAffordable().link(), currencyFormatter.format(filter.mostAffordable().price())));
            }
            if (filter.topTier() != null) {
                sb.append(String.format("LỰA CHỌN CẤU HÌNH MẠNH NHẤT: [%s](%s) với giá %s VNĐ\n",
                        filter.topTier().name(), filter.topTier().link(), currencyFormatter.format(filter.topTier().price())));
            }
            sb.append(String.format("Mức giá trung bình nhóm: %s VNĐ\n", currencyFormatter.format(filter.averagePrice())));
        } else {
            sb.append("KHÔNG CÓ SẢN PHẨM THỎA MÃN ĐIỀU KIỆN GIÁ NÀY.\n");
            if (filter.cheapestOverall() != null) {
                sb.append(String.format("Sản phẩm có giá thấp nhất hiện tại trong phân loại [%s] là: [%s](%s) với giá %s VNĐ (Tồn kho: %d)\n",
                        filter.targetScope(), filter.cheapestOverall().name(), filter.cheapestOverall().link(),
                        currencyFormatter.format(filter.cheapestOverall().price()), filter.cheapestOverall().quantity()));
            }
        }

        StringBuilder instruction = new StringBuilder(PRICE_FILTER_SYSTEM_PROMPT);
        instruction.append("\n\n").append(sb);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateStockAnswer(String userMessage, ProductVectorStore.StockCheckResult stock, String historyContext) {
        StringBuilder sb = new StringBuilder();
        sb.append("=== KẾT QUẢ KIỂM TRA TỒN KHO TỪ VECTOR DATABASE ===\n");
        sb.append("Sản phẩm truy vấn: ").append(stock.queryProduct()).append("\n\n");

        if (!stock.inStockProducts().isEmpty()) {
            sb.append("CÁC SẢN PHẨM ĐANG CÒN HÀNG:\n");
            for (VectorDocument d : stock.inStockProducts()) {
                sb.append(String.format("• [%s](%s) - Giá: %s VNĐ - Số lượng còn lại: %d cái\n",
                        d.name(), d.link(), currencyFormatter.format(d.price()), d.quantity()));
            }
            sb.append("\n");
        }

        if (!stock.outOfStockProducts().isEmpty()) {
            sb.append("CÁC SẢN PHẨM TẠM HẾT HÀNG (Tồn kho = 0):\n");
            for (VectorDocument d : stock.outOfStockProducts()) {
                sb.append(String.format("• [%s](%s) - Giá: %s VNĐ - Tạm hết hàng\n",
                        d.name(), d.link(), currencyFormatter.format(d.price())));
            }
            sb.append("\n");
        }

        if (!stock.alternatives().isEmpty()) {
            sb.append("SẢN PHẨM THAY THẾ TƯƠNG ĐƯƠNG ĐANG CÒN HÀNG TẠI CỬA HÀNG:\n");
            for (VectorDocument d : stock.alternatives()) {
                sb.append(String.format("• [%s](%s) - Giá: %s VNĐ - Tồn kho: %d cái\n",
                        d.name(), d.link(), currencyFormatter.format(d.price()), d.quantity()));
            }
            sb.append("\n");
        }

        StringBuilder instruction = new StringBuilder(STOCK_SYSTEM_PROMPT);
        instruction.append("\n\n").append(sb);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateUsageAnswer(String userMessage, ProductVectorStore.UsageRecommendationResult usage, String historyContext) {
        StringBuilder sb = new StringBuilder();
        sb.append("=== KẾT QUẢ TƯ VẤN THEO NHU CẦU TỪ VECTOR DATABASE ===\n");
        sb.append("Nhu cầu khách hàng: ").append(usage.intentTitle()).append("\n");
        sb.append("Tiêu chuẩn lựa chọn: ").append(usage.adviceReason()).append("\n\n");

        sb.append("DANH SÁCH SẢN PHẨM ĐƯỢC CHỌN LỌC PHÙ HỢP NHẤT:\n");
        for (VectorDocument d : usage.recommendedProducts()) {
            sb.append(String.format("• [%s](%s)\n", d.name(), d.link()));
            sb.append(String.format("  - Phân loại: %s\n", d.category()));
            sb.append(String.format("  - Giá bán: %s VNĐ\n", currencyFormatter.format(d.price())));
            sb.append(String.format("  - Tồn kho: %d\n", d.quantity()));
            d.specs().forEach((k, v) -> sb.append(String.format("  - %s: %s\n", k, v)));
            if (d.description() != null && !d.description().isBlank()) {
                sb.append(String.format("  - Mô tả: %s\n", d.description()));
            }
            sb.append("\n");
        }

        StringBuilder instruction = new StringBuilder(USAGE_SYSTEM_PROMPT);
        instruction.append("\n\n").append(sb);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generatePolicyAnswer(String userMessage, String historyContext) {
        StringBuilder instruction = new StringBuilder(STORE_POLICY_PROMPT);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateComparisonAnswer(String userMessage, ProductVectorStore.ComparisonResult compResult, String historyContext) {
        StringBuilder instruction = new StringBuilder(COMPARISON_SYSTEM_PROMPT);
        instruction.append("\n\n").append(compResult.comparisonData());
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateExtremesAnswer(String userMessage, ProductVectorStore.ExtremesResult extremes, String historyContext) {
        StringBuilder sb = new StringBuilder();
        sb.append("=== DỮ LIỆU PHÂN TÍCH 'CÁI NHẤT' TỪ VECTOR DATABASE ===\n");
        sb.append("Danh mục phân tích: ").append(extremes.categoryName()).append("\n");
        sb.append("Tiêu chí truy vấn: ").append(extremes.extremeType()).append("\n\n");

        VectorDocument top = extremes.targetProduct();
        sb.append(String.format("SẢN PHẨM ĐỨNG ĐẦU TIÊU CHÍ: [%s](%s)\n", top.name(), top.link()));
        sb.append(String.format(" - Giá bán: %s VNĐ\n", currencyFormatter.format(top.price())));
        sb.append(String.format(" - Tồn kho: %d\n", top.quantity()));
        top.specs().forEach((k, v) -> sb.append(String.format(" - %s: %s\n", k, v)));
        if (top.description() != null && !top.description().isBlank()) {
            sb.append(String.format(" - Mô tả: %s\n", top.description()));
        }
        sb.append("\n");

        sb.append("BỐI CẢNH GIÁ CẢ TOÀN DANH MỤC:\n");
        sb.append(String.format(" - Sản phẩm có giá rẻ nhất: [%s](%s) (%s VNĐ)\n",
            extremes.cheapest().name(), extremes.cheapest().link(), currencyFormatter.format(extremes.cheapest().price())));
        sb.append(String.format(" - Sản phẩm có giá đắt nhất: [%s](%s) (%s VNĐ)\n",
            extremes.mostExpensive().name(), extremes.mostExpensive().link(), currencyFormatter.format(extremes.mostExpensive().price())));
        sb.append(String.format(" - Mức giá trung bình: %s VNĐ\n\n", currencyFormatter.format(extremes.averagePrice())));

        sb.append("CÁC SẢN PHẨM KHÁC TRONG DANH MỤC ĐỂ ĐỐI CHIẾU:\n");
        for (VectorDocument d : extremes.allCategoryProducts()) {
            sb.append(String.format(" • [%s](%s) - %s VNĐ (Tồn kho: %d)\n",
                    d.name(), d.link(), currencyFormatter.format(d.price()), d.quantity()));
        }

        StringBuilder instruction = new StringBuilder(EXTREMES_SYSTEM_PROMPT);
        instruction.append("\n\n").append(sb);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateOrderAnswer(String userMessage, String username, String historyContext) {
        Long specificOrderId = orderAiService.extractOrderId(userMessage);

        String orderContextData;
        if (specificOrderId != null) {
            Optional<OrderAiService.OrderDto> specificOrder = orderAiService.getSpecificOrder(username, specificOrderId);
            if (specificOrder.isPresent()) {
                orderContextData = orderAiService.buildSpecificOrderPromptData(specificOrder.get());
            } else {
                orderContextData = String.format("KẾT QUẢ TÌM KIẾM: Không tìm thấy đơn hàng #%d nào thuộc tài khoản '%s'. Khách hàng có thể kiểm tra danh sách đơn của mình tại link [/orders/my](/orders/my).",
                        specificOrderId, username);
            }
        } else {
            OrderAiService.CustomerOrderStats stats = orderAiService.getCustomerStats(username);
            orderContextData = orderAiService.buildStatsPromptData(stats);
        }

        StringBuilder instruction = new StringBuilder(ORDER_LOOKUP_SYSTEM_PROMPT);
        instruction.append("\n\n").append(orderContextData);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateVectorAnswer(String userMessage, List<VectorDocument> docs, String historyContext) {
        StringBuilder sb = new StringBuilder();
        sb.append("=== DANH SÁCH SẢN PHẨM PHÙ HỢP TỪ VECTOR DATABASE ===\n");
        for (VectorDocument d : docs) {
            sb.append(String.format("• [%s](%s)\n", d.name(), d.link()));
            sb.append(String.format("  - Danh mục: %s\n", d.category()));
            sb.append(String.format("  - Giá bán: %s VNĐ\n", currencyFormatter.format(d.price())));
            sb.append(String.format("  - Tồn kho: %d\n", d.quantity()));
            d.specs().forEach((k, v) -> sb.append(String.format("  - %s: %s\n", k, v)));
            if (d.description() != null && !d.description().isBlank()) {
                sb.append(String.format("  - Mô tả: %s\n", d.description()));
            }
            sb.append("\n");
        }

        StringBuilder instruction = new StringBuilder(STANDARD_RAG_PROMPT);
        instruction.append("\n\nDU_LIEU_VECTOR_DB:\n").append(sb);
        if (!historyContext.isEmpty()) {
            instruction.append("\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n").append(historyContext);
        }

        return callGemini(instruction.toString(), userMessage, true);
    }

    private String generateStandardAnswer(String userMessage, List<ProductLookup.ProductInfo> products, String historyContext)
            throws JsonProcessingException {
        String data = objectMapper.writeValueAsString(products);
        String systemInstruction = STANDARD_RAG_PROMPT + "\n\nDU_LIEU_VECTOR_DB:\n" + data;
        if (!historyContext.isEmpty()) {
            systemInstruction += "\nLỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ:\n" + historyContext;
        }

        return callGemini(systemInstruction, userMessage, true);
    }

    private String callGemini(String systemInstruction, String userMessage, boolean useShoppingTools) {
        String answer;
        try {
            var prompt = chatClient.prompt().system(systemInstruction).user(userMessage);
            if (useShoppingTools) {
                prompt = prompt.tools(shoppingAgentTools);
            }
            answer = prompt.call().content();
        } catch (RuntimeException failure) {
            logGeminiFailure(failure);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, AI_UNAVAILABLE);
        }
        if (answer == null || answer.isBlank()) {
            log.warn("Gemini returned an empty response");
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, AI_UNAVAILABLE);
        }
        return answer;
    }

    private void logGeminiFailure(Throwable failure) {
        Throwable cause = failure;
        while (true) {
            if (cause instanceof ApiException apiError) {
                log.warn("Gemini API returned HTTP {} ({}): {}",
                        apiError.code(), apiError.status(), describeGeminiError(apiError.message()));
                return;
            }
            Throwable next = cause.getCause();
            if (next == null || next == cause) {
                log.warn("Gemini request failed with {}", cause.getClass().getSimpleName());
                return;
            }
            cause = next;
        }
    }

    private String describeGeminiError(String message) {
        String detail = message == null ? "" : message.toLowerCase(Locale.ROOT);
        if (detail.contains("api key") || detail.contains("api_key")) {
            return "API key rejected or restricted";
        }
        if (detail.contains("billing") || detail.contains("user location")) {
            return "billing or region restriction";
        }
        if (detail.contains("thought_signature") || detail.contains("thought signature")) {
            return "missing or invalid function-call thought signature";
        }
        if (detail.contains("temperature") || detail.contains("top_p") || detail.contains("top_k")) {
            return "unsupported or invalid sampling parameter";
        }
        if (detail.contains("model") && (detail.contains("not found") || detail.contains("not supported"))) {
            return "model unavailable or unsupported for this request";
        }
        return "no recognized diagnostic in Google response";
    }

    private String formatHistory(List<ChatController.MessageItem> history) {
        if (history == null || history.isEmpty()) return "";
        int start = Math.max(0, history.size() - 6);
        StringBuilder sb = new StringBuilder();
        for (int i = start; i < history.size(); i++) {
            var item = history.get(i);
            if (item != null && item.content() != null && !item.content().isBlank()) {
                String sender = "user".equalsIgnoreCase(item.role()) ? "Khách: " : "Trợ lý: ";
                sb.append(sender).append(item.content().trim()).append("\n");
            }
        }
        return sb.toString().trim();
    }
}
