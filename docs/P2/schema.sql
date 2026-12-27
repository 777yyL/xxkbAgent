--
-- PostgreSQL database dump
--



SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: vector; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;


--
-- Name: EXTENSION vector; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION vector IS 'vector data type and ivfflat and hnsw access methods';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: access_revision; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.access_revision (
    tenant_id uuid NOT NULL,
    version bigint DEFAULT 1 NOT NULL
);


--
-- Name: access_session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.access_session (
    tenant_id uuid NOT NULL,
    digest text NOT NULL,
    account_id uuid NOT NULL,
    expires_at timestamp with time zone NOT NULL
);


--
-- Name: account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    oa_id text NOT NULL,
    display_name text NOT NULL,
    enabled boolean DEFAULT true NOT NULL
);


--
-- Name: activity; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id uuid,
    knowledge_id uuid,
    channel text NOT NULL,
    action text NOT NULL,
    query text,
    CONSTRAINT activity_action_check CHECK ((action = ANY (ARRAY['view'::text, 'download'::text, 'search'::text])))
);


--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


--
-- Name: asset; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.asset (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    storage_key uuid DEFAULT gen_random_uuid() NOT NULL,
    filename text NOT NULL,
    size_bytes bigint NOT NULL,
    mime text NOT NULL,
    checksum text NOT NULL,
    CONSTRAINT asset_size_bytes_check CHECK ((size_bytes >= 0))
);


--
-- Name: attachment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attachment (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    knowledge_id uuid NOT NULL,
    asset_id uuid NOT NULL,
    purpose text NOT NULL,
    revision integer DEFAULT 1 NOT NULL,
    CONSTRAINT attachment_purpose_check CHECK ((purpose = ANY (ARRAY['preview'::text, 'attachment'::text])))
);


--
-- Name: audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    actor_id uuid,
    action text NOT NULL,
    target_kind text NOT NULL,
    target_id uuid NOT NULL,
    changes jsonb NOT NULL
);


--
-- Name: chunk; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chunk (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    knowledge_id uuid NOT NULL,
    revision integer NOT NULL,
    ordinal integer NOT NULL,
    content text NOT NULL,
    locator jsonb DEFAULT '{}'::jsonb NOT NULL,
    embedding public.vector,
    model text,
    CONSTRAINT chunk_check CHECK (((embedding IS NULL) = (model IS NULL))),
    CONSTRAINT chunk_ordinal_check CHECK ((ordinal >= 0)),
    CONSTRAINT chunk_revision_check CHECK ((revision > 0))
);


--
-- Name: configuration; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.configuration (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    namespace text NOT NULL,
    stage text NOT NULL,
    settings jsonb NOT NULL,
    revision integer DEFAULT 1 NOT NULL,
    CONSTRAINT configuration_stage_check CHECK ((stage = ANY (ARRAY['draft'::text, 'published'::text])))
);


--
-- Name: directory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.directory (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    parent_id uuid,
    name text NOT NULL,
    kind text NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    CONSTRAINT directory_check CHECK ((parent_id IS DISTINCT FROM id)),
    CONSTRAINT directory_kind_check CHECK ((kind = ANY (ARRAY['industry'::text, 'business'::text, 'common'::text, 'folder'::text]))),
    CONSTRAINT directory_name_check CHECK ((btrim(name) <> ''::text))
);


--
-- Name: favorite; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.favorite (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id uuid NOT NULL,
    knowledge_id uuid NOT NULL
);


--
-- Name: heartbeat; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.heartbeat (
    service text NOT NULL,
    seen_at timestamp with time zone NOT NULL
);


--
-- Name: import_batch; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.import_batch (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    actor_id uuid NOT NULL,
    total integer NOT NULL,
    CONSTRAINT import_batch_total_check CHECK ((total > 0))
);


--
-- Name: import_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.import_item (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    batch_id uuid NOT NULL,
    row_no integer NOT NULL,
    source_path text NOT NULL,
    mapping jsonb DEFAULT '{}'::jsonb NOT NULL,
    result text DEFAULT 'pending'::text NOT NULL,
    error text,
    knowledge_id uuid,
    CONSTRAINT import_item_result_check CHECK ((result = ANY (ARRAY['pending'::text, 'created'::text, 'referenced'::text, 'replaced'::text, 'skipped'::text, 'incomplete'::text, 'failed'::text]))),
    CONSTRAINT import_item_row_no_check CHECK ((row_no > 0))
);


--
-- Name: job; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    knowledge_id uuid NOT NULL,
    revision integer NOT NULL,
    kind text NOT NULL,
    state text DEFAULT 'pending'::text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    max_attempts integer DEFAULT 3 NOT NULL,
    run_after timestamp with time zone DEFAULT now() NOT NULL,
    lease_until timestamp with time zone,
    lease_token uuid,
    error text,
    CONSTRAINT job_attempts_check CHECK ((attempts >= 0)),
    CONSTRAINT job_check CHECK (((state = 'running'::text) = ((lease_until IS NOT NULL) AND (lease_token IS NOT NULL)))),
    CONSTRAINT job_max_attempts_check CHECK ((max_attempts > 0)),
    CONSTRAINT job_revision_check CHECK ((revision > 0)),
    CONSTRAINT job_state_check CHECK ((state = ANY (ARRAY['pending'::text, 'running'::text, 'done'::text, 'failed'::text, 'cancelled'::text])))
);


--
-- Name: knowledge; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    title text NOT NULL,
    summary text,
    directory_id uuid NOT NULL,
    type_id uuid,
    owner_id uuid NOT NULL,
    kind text NOT NULL,
    original_id uuid,
    body text,
    url text,
    revision integer DEFAULT 1 NOT NULL,
    state text DEFAULT 'offline'::text NOT NULL,
    preview_state text DEFAULT 'pending'::text NOT NULL,
    index_state text DEFAULT 'pending'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    published_at timestamp with time zone,
    deleted_at timestamp with time zone,
    featured integer,
    pinned boolean DEFAULT false NOT NULL,
    CONSTRAINT knowledge_check CHECK (((state = 'deleted'::text) = (deleted_at IS NOT NULL))),
    CONSTRAINT knowledge_check1 CHECK (((state <> 'published'::text) OR (published_at IS NOT NULL))),
    CONSTRAINT knowledge_check2 CHECK (((kind = 'file'::text) = (original_id IS NOT NULL))),
    CONSTRAINT knowledge_check3 CHECK (((kind = 'article'::text) = (body IS NOT NULL))),
    CONSTRAINT knowledge_check4 CHECK (((kind = 'link'::text) = (url IS NOT NULL))),
    CONSTRAINT knowledge_index_state_check CHECK ((index_state = ANY (ARRAY['pending'::text, 'ready'::text, 'failed'::text, 'skipped'::text]))),
    CONSTRAINT knowledge_kind_check CHECK ((kind = ANY (ARRAY['file'::text, 'article'::text, 'link'::text]))),
    CONSTRAINT knowledge_preview_state_check CHECK ((preview_state = ANY (ARRAY['pending'::text, 'ready'::text, 'failed'::text, 'skipped'::text]))),
    CONSTRAINT knowledge_revision_check CHECK ((revision > 0)),
    CONSTRAINT knowledge_state_check CHECK ((state = ANY (ARRAY['published'::text, 'offline'::text, 'deleted'::text]))),
    CONSTRAINT knowledge_title_check CHECK ((btrim(title) <> ''::text))
);


--
-- Name: knowledge_ref; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_ref (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    knowledge_id uuid NOT NULL,
    directory_id uuid NOT NULL
);


--
-- Name: knowledge_tag; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_tag (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    knowledge_id uuid NOT NULL,
    tag_id uuid NOT NULL
);


--
-- Name: material_type; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.material_type (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: membership; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.membership (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id uuid NOT NULL,
    industry_id uuid NOT NULL
);


--
-- Name: role_grant; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_grant (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id uuid NOT NULL,
    directory_id uuid,
    role text NOT NULL,
    CONSTRAINT role_grant_check CHECK (((role = 'admin'::text) = (directory_id IS NULL))),
    CONSTRAINT role_grant_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'directory'::text, 'file'::text])))
);


--
-- Name: tag; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tag (
    tenant_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    dimension text,
    enabled boolean DEFAULT true NOT NULL
);


--
-- Name: tenant; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tenant (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    enabled boolean DEFAULT true NOT NULL
);


--
-- Name: access_revision access_revision_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.access_revision
    ADD CONSTRAINT access_revision_pkey PRIMARY KEY (tenant_id);


--
-- Name: access_session access_session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.access_session
    ADD CONSTRAINT access_session_pkey PRIMARY KEY (tenant_id, digest);


--
-- Name: account account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: account account_tenant_id_oa_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_tenant_id_oa_id_key UNIQUE (tenant_id, oa_id);


--
-- Name: activity activity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: asset asset_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset
    ADD CONSTRAINT asset_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: asset asset_tenant_id_storage_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset
    ADD CONSTRAINT asset_tenant_id_storage_key_key UNIQUE (tenant_id, storage_key);


--
-- Name: attachment attachment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attachment
    ADD CONSTRAINT attachment_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: attachment attachment_tenant_id_knowledge_id_asset_id_purpose_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attachment
    ADD CONSTRAINT attachment_tenant_id_knowledge_id_asset_id_purpose_key UNIQUE (tenant_id, knowledge_id, asset_id, purpose);


--
-- Name: audit audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: chunk chunk_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chunk
    ADD CONSTRAINT chunk_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: chunk chunk_tenant_id_knowledge_id_revision_ordinal_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chunk
    ADD CONSTRAINT chunk_tenant_id_knowledge_id_revision_ordinal_key UNIQUE (tenant_id, knowledge_id, revision, ordinal);


--
-- Name: configuration configuration_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuration
    ADD CONSTRAINT configuration_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: configuration configuration_tenant_id_namespace_stage_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuration
    ADD CONSTRAINT configuration_tenant_id_namespace_stage_key UNIQUE (tenant_id, namespace, stage);


--
-- Name: directory directory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.directory
    ADD CONSTRAINT directory_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: directory directory_tenant_id_parent_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.directory
    ADD CONSTRAINT directory_tenant_id_parent_id_name_key UNIQUE NULLS NOT DISTINCT (tenant_id, parent_id, name);


--
-- Name: favorite favorite_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorite
    ADD CONSTRAINT favorite_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: favorite favorite_tenant_id_account_id_knowledge_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorite
    ADD CONSTRAINT favorite_tenant_id_account_id_knowledge_id_key UNIQUE (tenant_id, account_id, knowledge_id);


--
-- Name: heartbeat heartbeat_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.heartbeat
    ADD CONSTRAINT heartbeat_pkey PRIMARY KEY (service);


--
-- Name: import_batch import_batch_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_batch
    ADD CONSTRAINT import_batch_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: import_item import_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_item
    ADD CONSTRAINT import_item_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: import_item import_item_tenant_id_batch_id_row_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_item
    ADD CONSTRAINT import_item_tenant_id_batch_id_row_no_key UNIQUE (tenant_id, batch_id, row_no);


--
-- Name: job job_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job
    ADD CONSTRAINT job_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: job job_tenant_id_knowledge_id_revision_kind_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job
    ADD CONSTRAINT job_tenant_id_knowledge_id_revision_kind_key UNIQUE (tenant_id, knowledge_id, revision, kind);


--
-- Name: knowledge knowledge_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge
    ADD CONSTRAINT knowledge_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: knowledge_ref knowledge_ref_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_ref
    ADD CONSTRAINT knowledge_ref_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: knowledge_ref knowledge_ref_tenant_id_knowledge_id_directory_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_ref
    ADD CONSTRAINT knowledge_ref_tenant_id_knowledge_id_directory_id_key UNIQUE (tenant_id, knowledge_id, directory_id);


--
-- Name: knowledge_tag knowledge_tag_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_tag
    ADD CONSTRAINT knowledge_tag_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: knowledge_tag knowledge_tag_tenant_id_knowledge_id_tag_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_tag
    ADD CONSTRAINT knowledge_tag_tenant_id_knowledge_id_tag_id_key UNIQUE (tenant_id, knowledge_id, tag_id);


--
-- Name: material_type material_type_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.material_type
    ADD CONSTRAINT material_type_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: material_type material_type_tenant_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.material_type
    ADD CONSTRAINT material_type_tenant_id_name_key UNIQUE (tenant_id, name);


--
-- Name: membership membership_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.membership
    ADD CONSTRAINT membership_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: membership membership_tenant_id_account_id_industry_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.membership
    ADD CONSTRAINT membership_tenant_id_account_id_industry_id_key UNIQUE (tenant_id, account_id, industry_id);


--
-- Name: role_grant role_grant_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grant
    ADD CONSTRAINT role_grant_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: role_grant role_grant_tenant_id_account_id_role_directory_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grant
    ADD CONSTRAINT role_grant_tenant_id_account_id_role_directory_id_key UNIQUE NULLS NOT DISTINCT (tenant_id, account_id, role, directory_id);


--
-- Name: tag tag_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tag
    ADD CONSTRAINT tag_pkey PRIMARY KEY (tenant_id, id);


--
-- Name: tag tag_tenant_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tag
    ADD CONSTRAINT tag_tenant_id_name_key UNIQUE (tenant_id, name);


--
-- Name: tenant tenant_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant
    ADD CONSTRAINT tenant_code_key UNIQUE (code);


--
-- Name: tenant tenant_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant
    ADD CONSTRAINT tenant_pkey PRIMARY KEY (id);


--
-- Name: activity_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX activity_time ON public.activity USING btree (tenant_id, action, created_at DESC);


--
-- Name: audit_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX audit_time ON public.audit USING btree (tenant_id, created_at DESC);


--
-- Name: chunk_search; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX chunk_search ON public.chunk USING gin (to_tsvector('simple'::regconfig, content));


--
-- Name: directory_parent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX directory_parent ON public.directory USING btree (tenant_id, parent_id, "position");


--
-- Name: file_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX file_lookup ON public.asset USING btree (tenant_id, checksum);


--
-- Name: grant_scope; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX grant_scope ON public.role_grant USING btree (tenant_id, directory_id);


--
-- Name: import_owner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX import_owner ON public.import_batch USING btree (tenant_id, actor_id, created_at DESC);


--
-- Name: job_queue; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX job_queue ON public.job USING btree (tenant_id, state, run_after);


--
-- Name: knowledge_listing; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX knowledge_listing ON public.knowledge USING btree (tenant_id, state, directory_id, updated_at DESC);


--
-- Name: personal_activity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX personal_activity ON public.activity USING btree (tenant_id, account_id, created_at DESC);


--
-- Name: preview_asset; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX preview_asset ON public.attachment USING btree (tenant_id, knowledge_id, purpose);


--
-- Name: ref_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ref_lookup ON public.knowledge_ref USING btree (tenant_id, directory_id);


--
-- Name: session_account; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX session_account ON public.access_session USING btree (tenant_id, account_id);


--
-- Name: access_revision access_revision_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.access_revision
    ADD CONSTRAINT access_revision_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: access_session access_session_tenant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.access_session
    ADD CONSTRAINT access_session_tenant_id_account_id_fkey FOREIGN KEY (tenant_id, account_id) REFERENCES public.account(tenant_id, id);


--
-- Name: access_session access_session_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.access_session
    ADD CONSTRAINT access_session_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: account account_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: activity activity_tenant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_tenant_id_account_id_fkey FOREIGN KEY (tenant_id, account_id) REFERENCES public.account(tenant_id, id);


--
-- Name: activity activity_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: activity activity_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity
    ADD CONSTRAINT activity_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE SET NULL (knowledge_id);


--
-- Name: asset asset_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.asset
    ADD CONSTRAINT asset_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: attachment attachment_tenant_id_asset_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attachment
    ADD CONSTRAINT attachment_tenant_id_asset_id_fkey FOREIGN KEY (tenant_id, asset_id) REFERENCES public.asset(tenant_id, id);


--
-- Name: attachment attachment_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attachment
    ADD CONSTRAINT attachment_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: attachment attachment_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attachment
    ADD CONSTRAINT attachment_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE CASCADE;


--
-- Name: audit audit_tenant_id_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_tenant_id_actor_id_fkey FOREIGN KEY (tenant_id, actor_id) REFERENCES public.account(tenant_id, id);


--
-- Name: audit audit_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: chunk chunk_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chunk
    ADD CONSTRAINT chunk_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: chunk chunk_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chunk
    ADD CONSTRAINT chunk_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE CASCADE;


--
-- Name: configuration configuration_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuration
    ADD CONSTRAINT configuration_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: directory directory_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.directory
    ADD CONSTRAINT directory_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: directory directory_tenant_id_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.directory
    ADD CONSTRAINT directory_tenant_id_parent_id_fkey FOREIGN KEY (tenant_id, parent_id) REFERENCES public.directory(tenant_id, id);


--
-- Name: favorite favorite_tenant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorite
    ADD CONSTRAINT favorite_tenant_id_account_id_fkey FOREIGN KEY (tenant_id, account_id) REFERENCES public.account(tenant_id, id);


--
-- Name: favorite favorite_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorite
    ADD CONSTRAINT favorite_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: favorite favorite_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favorite
    ADD CONSTRAINT favorite_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE CASCADE;


--
-- Name: import_batch import_batch_tenant_id_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_batch
    ADD CONSTRAINT import_batch_tenant_id_actor_id_fkey FOREIGN KEY (tenant_id, actor_id) REFERENCES public.account(tenant_id, id);


--
-- Name: import_batch import_batch_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_batch
    ADD CONSTRAINT import_batch_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: import_item import_item_tenant_id_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_item
    ADD CONSTRAINT import_item_tenant_id_batch_id_fkey FOREIGN KEY (tenant_id, batch_id) REFERENCES public.import_batch(tenant_id, id);


--
-- Name: import_item import_item_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_item
    ADD CONSTRAINT import_item_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: import_item import_item_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_item
    ADD CONSTRAINT import_item_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE SET NULL (knowledge_id);


--
-- Name: job job_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job
    ADD CONSTRAINT job_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: job job_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job
    ADD CONSTRAINT job_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE CASCADE;


--
-- Name: knowledge_ref knowledge_ref_tenant_id_directory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_ref
    ADD CONSTRAINT knowledge_ref_tenant_id_directory_id_fkey FOREIGN KEY (tenant_id, directory_id) REFERENCES public.directory(tenant_id, id);


--
-- Name: knowledge_ref knowledge_ref_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_ref
    ADD CONSTRAINT knowledge_ref_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: knowledge_ref knowledge_ref_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_ref
    ADD CONSTRAINT knowledge_ref_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE CASCADE;


--
-- Name: knowledge_tag knowledge_tag_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_tag
    ADD CONSTRAINT knowledge_tag_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: knowledge_tag knowledge_tag_tenant_id_knowledge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_tag
    ADD CONSTRAINT knowledge_tag_tenant_id_knowledge_id_fkey FOREIGN KEY (tenant_id, knowledge_id) REFERENCES public.knowledge(tenant_id, id) ON DELETE CASCADE;


--
-- Name: knowledge_tag knowledge_tag_tenant_id_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_tag
    ADD CONSTRAINT knowledge_tag_tenant_id_tag_id_fkey FOREIGN KEY (tenant_id, tag_id) REFERENCES public.tag(tenant_id, id);


--
-- Name: knowledge knowledge_tenant_id_directory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge
    ADD CONSTRAINT knowledge_tenant_id_directory_id_fkey FOREIGN KEY (tenant_id, directory_id) REFERENCES public.directory(tenant_id, id);


--
-- Name: knowledge knowledge_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge
    ADD CONSTRAINT knowledge_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: knowledge knowledge_tenant_id_original_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge
    ADD CONSTRAINT knowledge_tenant_id_original_id_fkey FOREIGN KEY (tenant_id, original_id) REFERENCES public.asset(tenant_id, id);


--
-- Name: knowledge knowledge_tenant_id_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge
    ADD CONSTRAINT knowledge_tenant_id_owner_id_fkey FOREIGN KEY (tenant_id, owner_id) REFERENCES public.account(tenant_id, id);


--
-- Name: knowledge knowledge_tenant_id_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge
    ADD CONSTRAINT knowledge_tenant_id_type_id_fkey FOREIGN KEY (tenant_id, type_id) REFERENCES public.material_type(tenant_id, id);


--
-- Name: material_type material_type_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.material_type
    ADD CONSTRAINT material_type_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: membership membership_tenant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.membership
    ADD CONSTRAINT membership_tenant_id_account_id_fkey FOREIGN KEY (tenant_id, account_id) REFERENCES public.account(tenant_id, id);


--
-- Name: membership membership_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.membership
    ADD CONSTRAINT membership_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: membership membership_tenant_id_industry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.membership
    ADD CONSTRAINT membership_tenant_id_industry_id_fkey FOREIGN KEY (tenant_id, industry_id) REFERENCES public.directory(tenant_id, id);


--
-- Name: role_grant role_grant_tenant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grant
    ADD CONSTRAINT role_grant_tenant_id_account_id_fkey FOREIGN KEY (tenant_id, account_id) REFERENCES public.account(tenant_id, id);


--
-- Name: role_grant role_grant_tenant_id_directory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grant
    ADD CONSTRAINT role_grant_tenant_id_directory_id_fkey FOREIGN KEY (tenant_id, directory_id) REFERENCES public.directory(tenant_id, id);


--
-- Name: role_grant role_grant_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grant
    ADD CONSTRAINT role_grant_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: tag tag_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tag
    ADD CONSTRAINT tag_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id);


--
-- Name: access_revision; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.access_revision ENABLE ROW LEVEL SECURITY;

--
-- Name: access_session; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.access_session ENABLE ROW LEVEL SECURITY;

--
-- Name: account; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.account ENABLE ROW LEVEL SECURITY;

--
-- Name: activity; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.activity ENABLE ROW LEVEL SECURITY;

--
-- Name: asset; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.asset ENABLE ROW LEVEL SECURITY;

--
-- Name: attachment; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.attachment ENABLE ROW LEVEL SECURITY;

--
-- Name: audit; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.audit ENABLE ROW LEVEL SECURITY;

--
-- Name: chunk; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chunk ENABLE ROW LEVEL SECURITY;

--
-- Name: configuration; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.configuration ENABLE ROW LEVEL SECURITY;

--
-- Name: directory; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.directory ENABLE ROW LEVEL SECURITY;

--
-- Name: favorite; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.favorite ENABLE ROW LEVEL SECURITY;

--
-- Name: import_batch; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.import_batch ENABLE ROW LEVEL SECURITY;

--
-- Name: import_item; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.import_item ENABLE ROW LEVEL SECURITY;

--
-- Name: job; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.job ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_ref; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_ref ENABLE ROW LEVEL SECURITY;

--
-- Name: knowledge_tag; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.knowledge_tag ENABLE ROW LEVEL SECURITY;

--
-- Name: material_type; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.material_type ENABLE ROW LEVEL SECURITY;

--
-- Name: membership; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.membership ENABLE ROW LEVEL SECURITY;

--
-- Name: role_grant; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.role_grant ENABLE ROW LEVEL SECURITY;

--
-- Name: tag; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tag ENABLE ROW LEVEL SECURITY;

--
-- Name: access_revision tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.access_revision TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: access_session tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.access_session TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: account tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.account TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: activity tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.activity TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: asset tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.asset TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: attachment tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.attachment TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: audit tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.audit TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: chunk tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.chunk TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: configuration tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.configuration TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: directory tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.directory TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: favorite tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.favorite TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: import_batch tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.import_batch TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: import_item tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.import_item TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: job tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.job TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: knowledge tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.knowledge TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: knowledge_ref tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.knowledge_ref TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: knowledge_tag tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.knowledge_tag TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: material_type tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.material_type TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: membership tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.membership TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: role_grant tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.role_grant TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: tag tenant_scope; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY tenant_scope ON public.tag TO knowledge_app USING ((tenant_id = (NULLIF(current_setting('app.tenant'::text, true), ''::text))::uuid));


--
-- Name: TABLE access_revision; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,UPDATE ON TABLE public.access_revision TO knowledge_app;


--
-- Name: TABLE access_session; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE ON TABLE public.access_session TO knowledge_app;


--
-- Name: TABLE account; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.account TO knowledge_app;


--
-- Name: TABLE activity; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.activity TO knowledge_app;


--
-- Name: TABLE alembic_version; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.alembic_version TO knowledge_app;


--
-- Name: TABLE asset; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.asset TO knowledge_app;


--
-- Name: TABLE attachment; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.attachment TO knowledge_app;


--
-- Name: TABLE audit; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.audit TO knowledge_app;


--
-- Name: TABLE chunk; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.chunk TO knowledge_app;


--
-- Name: TABLE configuration; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.configuration TO knowledge_app;


--
-- Name: TABLE directory; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.directory TO knowledge_app;


--
-- Name: TABLE favorite; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.favorite TO knowledge_app;


--
-- Name: TABLE heartbeat; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.heartbeat TO knowledge_app;


--
-- Name: TABLE import_batch; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.import_batch TO knowledge_app;


--
-- Name: TABLE import_item; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.import_item TO knowledge_app;


--
-- Name: TABLE job; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.job TO knowledge_app;


--
-- Name: TABLE knowledge; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.knowledge TO knowledge_app;


--
-- Name: TABLE knowledge_ref; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.knowledge_ref TO knowledge_app;


--
-- Name: TABLE knowledge_tag; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.knowledge_tag TO knowledge_app;


--
-- Name: TABLE material_type; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.material_type TO knowledge_app;


--
-- Name: TABLE membership; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.membership TO knowledge_app;


--
-- Name: TABLE role_grant; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.role_grant TO knowledge_app;


--
-- Name: TABLE tag; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.tag TO knowledge_app;


--
-- Name: TABLE tenant; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.tenant TO knowledge_app;


--
-- PostgreSQL database dump complete
--
