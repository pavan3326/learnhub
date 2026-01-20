CREATE TABLE "learnhub"."business_units" (
	"bu_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"bu_key" varchar(100) NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"parent_bu_id" uuid,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."client_organizations" (
	"client_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_key" varchar(100) NOT NULL,
	"name" varchar(255) NOT NULL,
	"industry" varchar(100),
	"logo_url" text,
	"contact_email" varchar(255),
	"contact_phone" varchar(50),
	"address" text,
	"settings" jsonb DEFAULT '{}'::jsonb,
	"is_active" boolean DEFAULT true,
	"contract_start_date" date,
	"contract_end_date" date,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "client_organizations_client_key_unique" UNIQUE("client_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."client_product_licenses" (
	"license_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"license_type" varchar(50) DEFAULT 'standard',
	"max_users" integer,
	"start_date" date,
	"end_date" date,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."client_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"client_role" varchar(50) DEFAULT 'learner',
	"department" varchar(100),
	"employee_id" varchar(100),
	"is_active" boolean DEFAULT true,
	"joined_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "learnhub"."organizations" (
	"org_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_key" varchar(100) NOT NULL,
	"name" varchar(255) NOT NULL,
	"logo_url" text,
	"settings" jsonb DEFAULT '{}'::jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "organizations_org_key_unique" UNIQUE("org_key")
);
--> statement-breakpoint
CREATE TABLE "learnhub"."product_content_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"content_role" varchar(50) NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now(),
	"assigned_by" uuid
);
--> statement-breakpoint
CREATE TABLE "learnhub"."user_org_assignments" (
	"assignment_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"org_id" uuid,
	"business_unit_id" uuid,
	"product_id" uuid,
	"job_role" varchar(100),
	"job_title" varchar(255),
	"is_primary" boolean DEFAULT false,
	"assigned_at" timestamp with time zone DEFAULT now(),
	"assigned_by" uuid
);
--> statement-breakpoint
CREATE TABLE "learnhub"."user_system_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"system_role" varchar(50) NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now(),
	"granted_by" uuid
);
--> statement-breakpoint
ALTER TABLE "learnhub"."business_units" ADD CONSTRAINT "business_units_org_id_organizations_org_id_fk" FOREIGN KEY ("org_id") REFERENCES "learnhub"."organizations"("org_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."client_product_licenses" ADD CONSTRAINT "client_product_licenses_client_id_client_organizations_client_id_fk" FOREIGN KEY ("client_id") REFERENCES "learnhub"."client_organizations"("client_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."client_product_licenses" ADD CONSTRAINT "client_product_licenses_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."client_users" ADD CONSTRAINT "client_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."client_users" ADD CONSTRAINT "client_users_client_id_client_organizations_client_id_fk" FOREIGN KEY ("client_id") REFERENCES "learnhub"."client_organizations"("client_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."product_content_roles" ADD CONSTRAINT "product_content_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."product_content_roles" ADD CONSTRAINT "product_content_roles_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."product_content_roles" ADD CONSTRAINT "product_content_roles_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_org_assignments" ADD CONSTRAINT "user_org_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_org_assignments" ADD CONSTRAINT "user_org_assignments_org_id_organizations_org_id_fk" FOREIGN KEY ("org_id") REFERENCES "learnhub"."organizations"("org_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_org_assignments" ADD CONSTRAINT "user_org_assignments_business_unit_id_business_units_bu_id_fk" FOREIGN KEY ("business_unit_id") REFERENCES "learnhub"."business_units"("bu_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_org_assignments" ADD CONSTRAINT "user_org_assignments_product_id_cms_products_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "learnhub"."cms_products"("product_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_org_assignments" ADD CONSTRAINT "user_org_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_system_roles" ADD CONSTRAINT "user_system_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learnhub"."user_system_roles" ADD CONSTRAINT "user_system_roles_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "learnhub"."users"("id") ON DELETE no action ON UPDATE no action;