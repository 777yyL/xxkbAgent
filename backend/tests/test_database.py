"""Run only on the disposable database created by deploy/test.sh."""

import unittest
from uuid import uuid4

from app.db import database, set_tenant
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError


class DatabaseTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = database()
        cls.addClassCleanup(cls.engine.dispose)
        with cls.engine.connect() as conn:
            cls.henan = conn.scalar(text("SELECT id FROM tenant WHERE code='henan'"))
            cls.other = conn.scalar(text("SELECT id FROM tenant WHERE code='test'"))
            assert cls.other and cls.henan

    def setUp(self):
        self.conn = self.engine.connect()
        self.addCleanup(self.conn.close)  # rollback every test
        self.ids = {"t": self.henan, "a": uuid4(), "d": uuid4(), "k": uuid4()}
        set_tenant(self.conn, self.henan)
        self.sql(
            "INSERT INTO account(tenant_id,id,oa_id,display_name) VALUES (:t,:a,'u','用户')"
        )
        self.sql(
            "INSERT INTO directory(tenant_id,id,name,kind) VALUES (:t,:d,'公安','industry')"
        )
        self.sql("""INSERT INTO knowledge(tenant_id,id,title,directory_id,owner_id,kind,body)
                    VALUES (:t,:k,'测试',:d,:a,'article','样本')""")

    def sql(self, stmt, **params):
        return self.conn.execute(text(stmt), {**self.ids, **params})

    def rejects(self, code, stmt, **params):
        with self.assertRaises(DBAPIError) as caught, self.conn.begin_nested():
            self.sql(stmt, **params)
        self.assertEqual(caught.exception.orig.sqlstate, code)

    def test_isolation_and_reference(self):
        self.assertEqual(self.sql("SELECT count(*) FROM knowledge").scalar(), 1)
        set_tenant(self.conn, self.other)
        self.assertEqual(self.sql("SELECT count(*) FROM knowledge").scalar(), 0)
        self.rejects("42501", "INSERT INTO tag(tenant_id,name) VALUES (:t,'禁止')")
        self.sql(
            "INSERT INTO directory(tenant_id,id,name,kind) VALUES (:t,:d,'公安','industry')",
            t=self.other,
        )
        self.rejects(
            "23503",
            """INSERT INTO knowledge_ref(tenant_id,directory_id,knowledge_id)
                                VALUES (:t,:d,:k)""",
            t=self.other,
        )

    def test_pool_reset(self):
        self.conn.rollback()
        self.assertFalse(
            self.sql("SELECT NULLIF(current_setting('app.tenant', true),'')").scalar()
        )

    def test_grant(self):
        stmt = (
            "INSERT INTO role_grant(tenant_id,account_id,role) VALUES (:t,:a,'admin')"
        )
        self.sql(stmt)
        self.rejects("23505", stmt)
        self.rejects("23514", stmt.replace("'admin'", "'file'"))

    def test_state(self):
        self.rejects("23514", "UPDATE knowledge SET state='deleted'")
        self.rejects("23514", "UPDATE knowledge SET kind='file'")

    def test_job(self):
        stmt = "INSERT INTO job(tenant_id,knowledge_id,revision,kind) VALUES (:t,:k,1,'index')"
        self.sql(stmt)
        self.rejects("23505", stmt)
        self.rejects("23514", "UPDATE job SET state='running'")
        self.sql(stmt.replace(",1,", ",2,"))

    def test_import(self):
        self.sql(
            "INSERT INTO import_batch(tenant_id,id,actor_id,total) VALUES (:t,:k,:a,1)"
        )
        stmt = """INSERT INTO import_item(tenant_id,batch_id,row_no,source_path,result)
                  VALUES (:t,:k,1,'a.pdf','failed')"""
        self.sql(stmt)
        self.rejects("23505", stmt)
        self.sql("UPDATE import_item SET result='created' WHERE batch_id=:k")
        self.assertEqual(self.sql("SELECT count(*) FROM import_item").scalar(), 1)

    def test_audit(self):
        self.sql("""INSERT INTO audit(tenant_id,actor_id,action,target_kind,target_id,changes)
                    VALUES (:t,:a,'新增','knowledge',:k,'{}')""")
        self.rejects("42501", "DELETE FROM audit")
        self.rejects("42501", "UPDATE audit SET action='修改'")

    def test_vector(self):
        self.sql("""INSERT INTO chunk(tenant_id,knowledge_id,revision,ordinal,content,embedding,model)
                    VALUES (:t,:k,1,0,'样本','[1,0]','test')""")
        self.assertEqual(
            self.sql("SELECT embedding <-> '[1,0]' FROM chunk").scalar(), 0
        )
