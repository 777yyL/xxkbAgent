from http_case import HttpCase


class PermissionTest(HttpCase):
    def test_authentication(self):
        self.call("workspace", user="unknown", status=401)
        self.call("audit", user="wangxue", status=403)
        self.write("accounts", user="zhaochen", status=403, **self.accounts["liming"])
        self.call("logout", {}, "wangxue")
        self.call("workspace", user="wangxue", status=401)

    def test_admin_guard(self):
        a = self.accounts["liming"]
        self.write("accounts", status=409, **dict(a, grants=[]))
        self.write("accounts", status=409, **dict(a, enabled=False))
        self.write("accounts", status=409, **dict(a, grants=a["grants"] * 2))
        self.assertTrue(self.call("workspace")["admin"])

    def test_directory_rules(self):
        self.write(action="create", name="公安", kind="industry", status=409)
        self.write(
            action="create",
            name="越级",
            kind="folder",
            parent_id=self.ids["公安"],
            status=422,
        )
        self.write(action="delete", id=self.ids["公安"], status=409)
        self.write(
            action="move",
            id=self.ids["地市案例"],
            parent_id=self.ids["郑州"],
            status=422,
        )
        self.write(
            action="move",
            id=self.ids["地市案例"],
            parent_id=self.ids["普教"],
            user="zhangwei",
            status=403,
        )
        self.write(
            action="create", kind="industry", name="越权", user="zhangwei", status=403
        )
        self.write(
            action="rename",
            id=self.ids["郑州"],
            name="越权",
            user="wangxue",
            status=403,
        )

    def test_move_and_inheritance(self):
        root = self.write(
            action="create",
            kind="folder",
            name="新目录",
            user="zhangwei",
            parent_id=self.ids["执法办案"],
        )["id"]
        sub = self.write(
            action="create",
            kind="folder",
            name="子目录",
            user="zhangwei",
            parent_id=root,
        )["id"]
        move = {"action": "move", "id": root, "parent_id": self.ids["普教"]}
        self.assertEqual(self.write(preview=True, **move)["children"], 1)
        self.write(**move)
        self.write(action="rename", id=sub, name="无权限", user="zhangwei", status=403)
        self.write(action="delete", id=sub)
        self.write(action="delete", id=root)
        self.assertEqual(self.call("audit")[0]["action"], "删除目录")

    def test_multi_grant_and_revocation(self):
        a = self.accounts["zhaochen"]
        grants = [
            {"role": "directory", "directory_id": self.ids["公安"]},
            {"role": "file", "directory_id": self.ids["普教"]},
        ]
        self.write(
            "accounts",
            **dict(a, grants=grants, industries=[self.ids["公安"], self.ids["文教卫"]]),
        )
        old = self.call("workspace", user="zhaochen")
        self.assertEqual(len(old["accounts"]), 1)
        n = {i["name"]: i for i in old["nodes"]}
        self.assertTrue(n["郑州"]["manage"] and n["普教"]["files"])
        self.assertFalse(n["普教"]["manage"] or n["高教"]["files"])
        self.write("accounts", **dict(a, grants=grants[1:]))
        change = {
            "action": "rename",
            "id": self.ids["郑州"],
            "name": "拒绝",
            "user": "zhaochen",
        }
        self.write(version=old["version"], status=409, **change)
        self.write(status=403, **change)
        self.write("accounts", **a)

    def test_disable_and_reenable(self):
        a = self.accounts["wangxue"]
        self.write("accounts", **dict(a, enabled=False))
        self.call("workspace", user="wangxue", status=401)
        self.call("local/login/" + a["id"], {}, status=403)
        self.write("accounts", **a)
        self.call("workspace", user="wangxue", status=401)

    def test_order_and_disable(self):
        key = self.ids["文教卫"]
        self.write(action="up", id=key)
        self.assertEqual(
            next(n for n in self.call("workspace")["nodes"] if n["kind"] == "industry")[
                "id"
            ],
            key,
        )
        self.write(action="down", id=key)
        self.write(action="toggle", id=key)
        visible = self.call("workspace", user="zhaochen")["nodes"]
        self.assertNotIn("普教", [n["name"] for n in visible])
        self.write(action="toggle", id=key)

    def test_inactive_scope(self):
        key = self.ids["执法办案"]
        self.write(action="toggle", id=key)
        try:
            state = self.call("workspace", user="wangxue")
            self.assertNotIn(key, [n["id"] for n in state["nodes"]])
            self.assertFalse(any(n["files"] for n in state["nodes"]))
            self.assertEqual(state["accounts"][0]["grants"][0]["directory_id"], key)
        finally:
            self.write(action="toggle", id=key)
        self.assertTrue(
            any(n["files"] for n in self.call("workspace", user="wangxue")["nodes"])
        )

    def test_create_account_and_reject_duplicate(self):
        profile = {
            "display_name": "示例",
            "oa_id": "sample.user",
            "enabled": True,
            "industries": [],
            "grants": [],
        }
        uid = self.write("accounts", **profile)["id"]
        self.write("accounts", status=409, **profile)
        self.assertTrue(any(a["id"] == uid for a in self.call("workspace")["accounts"]))
