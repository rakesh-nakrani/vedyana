CREATE TABLE `admin_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(190) NOT NULL,
	`password_hash` varchar(100) NOT NULL,
	`role` varchar(10) NOT NULL DEFAULT 'staff',
	`is_active` boolean NOT NULL DEFAULT true,
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `admin_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `contact_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`phone` varchar(15) NOT NULL,
	`message` text NOT NULL,
	`is_read` boolean NOT NULL DEFAULT false,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `contact_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `counters` (
	`name` varchar(60) NOT NULL,
	`value` int NOT NULL DEFAULT 0,
	CONSTRAINT `counters_name` PRIMARY KEY(`name`)
);
--> statement-breakpoint
CREATE TABLE `coupons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(40) NOT NULL,
	`description` varchar(255) NOT NULL DEFAULT '',
	`type` varchar(10) NOT NULL,
	`value` int NOT NULL,
	`min_order` int NOT NULL DEFAULT 0,
	`max_discount` int NOT NULL DEFAULT 0,
	`usage_limit` int NOT NULL DEFAULT 0,
	`used_count` int NOT NULL DEFAULT 0,
	`prepaid_only` boolean NOT NULL DEFAULT false,
	`starts_at` datetime,
	`ends_at` datetime,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `coupons_id` PRIMARY KEY(`id`),
	CONSTRAINT `coupons_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`phone` varchar(15) NOT NULL,
	`name` varchar(120) NOT NULL DEFAULT '',
	`last_address` json,
	`whatsapp_opt_in` boolean NOT NULL DEFAULT true,
	`orders_count` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `customers_phone_unique` UNIQUE(`phone`)
);
--> statement-breakpoint
CREATE TABLE `message_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int,
	`event` varchar(40) NOT NULL,
	`phone` varchar(15) NOT NULL,
	`provider` varchar(20) NOT NULL,
	`status` varchar(10) NOT NULL,
	`detail` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `message_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`type` varchar(40) NOT NULL,
	`message` varchar(1000) NOT NULL,
	`actor` varchar(120) NOT NULL DEFAULT 'system',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `order_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`product_id` int NOT NULL,
	`variant_id` int NOT NULL,
	`product_name` varchar(200) NOT NULL,
	`variant_label` varchar(80) NOT NULL,
	`sku` varchar(80) NOT NULL DEFAULT '',
	`hsn_code` varchar(20) NOT NULL DEFAULT '',
	`gst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
	`unit_price` int NOT NULL,
	`mrp` int NOT NULL,
	`quantity` int NOT NULL,
	`line_total` int NOT NULL,
	`weight_grams` int NOT NULL DEFAULT 0,
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_number` varchar(20) NOT NULL,
	`access_token` varchar(64) NOT NULL,
	`customer_id` int NOT NULL,
	`phone` varchar(15) NOT NULL,
	`name` varchar(120) NOT NULL,
	`address` json NOT NULL,
	`state` varchar(60) NOT NULL,
	`pincode` varchar(6) NOT NULL,
	`payment_method` varchar(10) NOT NULL,
	`payment_status` varchar(12) NOT NULL DEFAULT 'pending',
	`status` varchar(30) NOT NULL,
	`subtotal` int NOT NULL,
	`discount` int NOT NULL DEFAULT 0,
	`coupon_code` varchar(40),
	`prepaid_discount` int NOT NULL DEFAULT 0,
	`shipping_fee` int NOT NULL DEFAULT 0,
	`cod_fee` int NOT NULL DEFAULT 0,
	`total` int NOT NULL,
	`razorpay_order_id` varchar(60),
	`razorpay_payment_id` varchar(60),
	`invoice_number` varchar(40),
	`invoice_date` datetime,
	`courier` varchar(80),
	`awb` varchar(60),
	`tracking_url` varchar(500),
	`shiprocket_order_id` varchar(40),
	`shiprocket_shipment_id` varchar(40),
	`call_attempts` int NOT NULL DEFAULT 0,
	`customer_note` varchar(500) NOT NULL DEFAULT '',
	`internal_note` text,
	`source` json,
	`confirmed_at` datetime,
	`shipped_at` datetime,
	`delivered_at` datetime,
	`cancelled_at` datetime,
	`cancel_reason` varchar(255),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_order_number_unique` UNIQUE(`order_number`)
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(120) NOT NULL,
	`kind` varchar(10) NOT NULL DEFAULT 'page',
	`title` varchar(200) NOT NULL,
	`body` mediumtext NOT NULL,
	`seo_description` varchar(400) NOT NULL DEFAULT '',
	`is_published` boolean NOT NULL DEFAULT true,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `pages_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `product_images` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`url` varchar(500) NOT NULL,
	`alt` varchar(255) NOT NULL DEFAULT '',
	`sort` int NOT NULL DEFAULT 0,
	CONSTRAINT `product_images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(160) NOT NULL,
	`name` varchar(200) NOT NULL,
	`subtitle` varchar(255) NOT NULL DEFAULT '',
	`category` varchar(120) NOT NULL DEFAULT '',
	`short_description` text NOT NULL,
	`description` mediumtext NOT NULL,
	`highlights` json NOT NULL,
	`ingredients` mediumtext NOT NULL,
	`specs` json NOT NULL,
	`how_to_use` json NOT NULL,
	`precautions` text NOT NULL,
	`faqs` json NOT NULL,
	`hsn_code` varchar(20) NOT NULL DEFAULT '',
	`gst_rate` decimal(5,2) NOT NULL DEFAULT '5.00',
	`seo_title` varchar(255) NOT NULL DEFAULT '',
	`seo_description` varchar(400) NOT NULL DEFAULT '',
	`is_active` boolean NOT NULL DEFAULT true,
	`sort` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`bucket` varchar(120) NOT NULL,
	`window_start` int NOT NULL,
	`hits` int NOT NULL DEFAULT 0,
	CONSTRAINT `rate_limits_bucket_window_start_pk` PRIMARY KEY(`bucket`,`window_start`)
);
--> statement-breakpoint
CREATE TABLE `review_media` (
	`id` int AUTO_INCREMENT NOT NULL,
	`review_id` int NOT NULL,
	`url` varchar(500) NOT NULL,
	`kind` varchar(10) NOT NULL,
	`sort` int NOT NULL DEFAULT 0,
	CONSTRAINT `review_media_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`phone` varchar(15) NOT NULL DEFAULT '',
	`rating` int NOT NULL,
	`title` varchar(200) NOT NULL DEFAULT '',
	`body` text NOT NULL,
	`status` varchar(10) NOT NULL DEFAULT 'pending',
	`verified_buyer` boolean NOT NULL DEFAULT false,
	`is_featured` boolean NOT NULL DEFAULT false,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`moderated_at` datetime,
	CONSTRAINT `reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` varchar(60) NOT NULL,
	`value` json NOT NULL,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `settings_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `variants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`label` varchar(80) NOT NULL,
	`sku` varchar(80) NOT NULL DEFAULT '',
	`price` int NOT NULL,
	`mrp` int NOT NULL,
	`stock` int NOT NULL DEFAULT 0,
	`weight_grams` int NOT NULL DEFAULT 0,
	`badge` varchar(40) NOT NULL DEFAULT '',
	`is_default` boolean NOT NULL DEFAULT false,
	`is_active` boolean NOT NULL DEFAULT true,
	`sort` int NOT NULL DEFAULT 0,
	CONSTRAINT `variants_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `message_log_order_idx` ON `message_log` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_events_order_idx` ON `order_events` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_items_order_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `orders_phone_idx` ON `orders` (`phone`);--> statement-breakpoint
CREATE INDEX `orders_created_idx` ON `orders` (`created_at`);--> statement-breakpoint
CREATE INDEX `orders_rzp_idx` ON `orders` (`razorpay_order_id`);--> statement-breakpoint
CREATE INDEX `product_images_product_idx` ON `product_images` (`product_id`);--> statement-breakpoint
CREATE INDEX `review_media_review_idx` ON `review_media` (`review_id`);--> statement-breakpoint
CREATE INDEX `reviews_product_status_idx` ON `reviews` (`product_id`,`status`);--> statement-breakpoint
CREATE INDEX `variants_product_idx` ON `variants` (`product_id`);