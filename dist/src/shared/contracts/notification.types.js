"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationPriority = exports.NotificationType = void 0;
var NotificationType;
(function (NotificationType) {
    NotificationType["LOW_STOCK"] = "LOW_STOCK";
    NotificationType["SALE_COMPLETED"] = "SALE_COMPLETED";
    NotificationType["PAYMENT_RECEIVED"] = "PAYMENT_RECEIVED";
    NotificationType["STOCK_TRANSFER_SENT"] = "STOCK_TRANSFER_SENT";
    NotificationType["DELIVERY_UPDATED"] = "DELIVERY_UPDATED";
    NotificationType["TEAM_INVITATION"] = "TEAM_INVITATION";
    NotificationType["PURCHASE_ORDER_RECEIVED"] = "PURCHASE_ORDER_RECEIVED";
    NotificationType["SYSTEM_ALERT"] = "SYSTEM_ALERT";
    NotificationType["BILLING_FAILED"] = "BILLING_FAILED";
    NotificationType["SUBSCRIPTION_RENEWED"] = "SUBSCRIPTION_RENEWED";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
var NotificationPriority;
(function (NotificationPriority) {
    NotificationPriority["LOW"] = "LOW";
    NotificationPriority["MEDIUM"] = "MEDIUM";
    NotificationPriority["HIGH"] = "HIGH";
    NotificationPriority["URGENT"] = "URGENT";
})(NotificationPriority || (exports.NotificationPriority = NotificationPriority = {}));
