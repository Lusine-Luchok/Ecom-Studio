
(() => {
    "use strict";

    const $ = id => document.getElementById(id);
    const tr = (hy, en) =>
        document.documentElement.lang === "en" ? en : hy;

    const status = (hy, en, bad = false) => {
        $("academy-status").textContent = tr(hy, en);
        $("academy-status").classList.toggle(
            "academy-status-error", bad
        );
    };

    if (!window.supabase?.createClient) {
        status(
            "Մուտքի ծառայությունը հասանելի չէ։ Թարմացրեք էջը։",
            "Sign-in service unavailable. Please reload.",
            true
        );
        return;
    }

    const db = window.supabase.createClient(
        "https://oalibmyeuxxzvzajuhcu.supabase.co",
        "sb_publishable_Rdm-VIo-NEcWMJCa4sh4YA_nJcANiBL"
    );

    const redirect =
        "https://lusine-luchok.github.io/Ecom-Studio/student.html";

    let rows = [];
    let me = null;
    let filter = "all";
    let recovery = false;
    let epoch = 0;

    const words = {
        all: ["Բոլորը", "All"],
        lesson: ["Դասեր", "Lessons"],
        video: ["Տեսանյութեր", "Videos"],
        app: ["Գործիքներ", "Tools"],
        resource: ["Նյութեր", "Resources"],
        homework: ["Առաջադրանքներ", "Homework"],
        announcement: ["Հայտարարություններ", "Announcements"]
    };

    const label = k => tr(...(words[k] || [k, k]));

    function node(tag, txt, cls) {
        const e = document.createElement(tag);
        if (txt != null) e.textContent = txt;
        if (cls) e.className = cls;
        return e;
    }

    function buttonsBusy(b) {
        document.querySelectorAll(
            "#academy-login button,#academy-recovery button"
        ).forEach(x => x.disabled = b);
    }

    function error(e) {
        const msg = String(e?.message || "");

        if (/rate|smtp|email.*(send|authoriz)|sending|email.*not allowed/i.test(msg)) {
            status(
                "Նամակն առայժմ չի ուղարկվել։ Փորձեք ավելի ուշ։",
                "Email could not be sent. Try again later.",
                true
            );
        } else if (/invalid login|invalid credentials/i.test(msg)) {
            status(
                "Էլ․ հասցեն կամ գաղտնաբառը սխալ է։",
                "Incorrect email or password.",
                true
            );
        } else if (/email not confirmed/i.test(msg)) {
            status(
                "Նախ հաստատեք Ձեր էլ․ հասցեն։",
                "Please verify your email first.",
                true
            );
        } else {
            status(
                "Գործողությունը չհաջողվեց։ Փորձեք նորից։",
                "Action failed. Please try again.",
                true
            );
        }
        console.error(e);
    }

    function email() {
        return $("login-email").value.trim().toLowerCase();
    }

    function validEmail() {
        return $("login-email").reportValidity();
    }

    async function perform(fn) {
        buttonsBusy(true);
        try {
            await fn();
        } catch (e) {
            error(e);
        } finally {
            buttonsBusy(false);
        }
    }

    // STUDENT REGISTRATION

    const nameLabel = node(
        "label",
        tr("Անուն և ազգանուն", "Full name")
    );

    nameLabel.htmlFor = "signup-name";

    const nameInput = node("input");

    nameInput.id = "signup-name";
    nameInput.type = "text";
    nameInput.placeholder = tr(
        "Միայն նոր գրանցման համար",
        "For new registration only"
    );
    nameInput.autocomplete = "name";
    nameInput.maxLength = 150;

    $("login-form").prepend(nameLabel, nameInput);

    $("login-form").addEventListener("submit", e => {
        e.preventDefault();

        perform(async () => {
            const { error: e } =
                await db.auth.signInWithPassword({
                    email: email(),
                    password: $("login-password").value
                });

            $("login-password").value = "";

            if (e) throw e;

            await refresh();
        });
    });

    $("signup").onclick = () => {
        if (!$("login-form").reportValidity()) return;

        const fullName = nameInput.value.trim();

        if (fullName.split(/\s+/).length < 2) {
            status(
                "Խնդրում ենք նշել Ձեր անունը և ազգանունը։",
                "Please enter your first and last name.",
                true
            );

            nameInput.focus();
            return;
        }

        perform(async () => {
            const { error: e } = await db.auth.signUp({
                email: email(),
                password: $("login-password").value,
                options: {
                    emailRedirectTo: redirect,
                    data: {
                        full_name: fullName
                    }
                }
            });

            $("login-password").value = "";

            if (e) throw e;

            status(
                "Եթե գրանցումը հաջողվել է, հաստատեք Ձեր էլ․ հասցեն ստացված նամակով։ Դրանից հետո Ձեր հայտը կուղարկվի ադմինիստրատորին։",
                "If registration succeeded, verify your email. Your request will then be submitted for approval."
            );
        });
    };

    // PASSWORD RECOVERY

    $("reset").onclick = () => {
        if (!validEmail()) return;

        perform(async () => {
            const { error: e } =
                await db.auth.resetPasswordForEmail(
                    email(),
                    { redirectTo: redirect }
                );

            if (e) throw e;

            status(
                "Եթե հաշիվն առկա է, կստանաք վերականգնման նամակ։",
                "If the account exists, you will receive a recovery email."
            );
        });
    };

    $("recovery-form").onsubmit = e => {
        e.preventDefault();

        perform(async () => {
            const { error: e } = await db.auth.updateUser({
                password: $("new-password").value
            });

            $("new-password").value = "";

            if (e) throw e;

            recovery = false;

            await db.auth.signOut();
            await refresh();

            status(
                "Նոր գաղտնաբառը պահպանված է։ Մուտք գործեք։",
                "Password saved. Sign in."
            );
        });
    };

    $("logout").onclick = async () => {
        await db.auth.signOut();
        await refresh();
    };

    function clear() {
        me = null;
        rows = [];

        $("materials").replaceChildren();
        $("member-list").replaceChildren();
        $("member-cohort").replaceChildren();

        $("registration-panel")?.remove();
        $("gift-admin-panel")?.remove();

        $("academy-admin").hidden = true;
        $("academy-dashboard").hidden = true;
    }

    // RESOURCE CARDS

    function draw() {
        const tabs = $("material-tabs");
        tabs.replaceChildren();

        Object.keys(words).forEach(k => {
            if (
                k !== "all" &&
                !rows.some(r => r.kind === k)
            ) return;

            const b = node("button", label(k));

            b.type = "button";
            b.setAttribute(
                "aria-pressed",
                String(filter === k)
            );

            b.onclick = () => {
                filter = k;
                draw();
            };

            tabs.append(b);
        });

        const q = $("material-search")
            .value.toLowerCase().trim();

        const list = rows.filter(r =>
            (filter === "all" || r.kind === filter) &&
            (!q || (r.title + " " + r.description)
                .toLowerCase().includes(q))
        );

        const target = $("materials");
        target.replaceChildren();

        if (!list.length) {
            target.append(node(
                "p",
                tr("Նյութեր չկան։", "No resources found.")
            ));
            return;
        }

        list.forEach(r => {
            const a = node("article", null, "academy-item");

            const cover = node(
                "div", null, "academy-cover"
            );

            cover.dataset.kind = r.kind;
            cover.setAttribute("aria-hidden", "true");

            const lesson = r.title.match(
                /(?:Դաս|Lesson)\s*0?(\d+)/i
            );

            const icons = {
                lesson: "🎓",
                app: "🧩",
                resource: "📚",
                video: "▶",
                homework: "📝",
                announcement: "📣"
            };

            cover.textContent =
                lesson && r.kind === "lesson"
                    ? String(lesson[1]).padStart(2, "0")
                    : icons[r.kind] || "✦";

            const brands = [
                [/chatgpt|openai/i, "openai.com"],
                [/gemini/i, "gemini.google.com"],
                [/deepseek/i, "deepseek.com"],
                [/gamma/i, "gamma.app"],
                [/canva/i, "canva.com"],
                [/claude/i, "claude.ai"],
                [/judge\.me/i, "judge.me"],
                [/pagefly/i, "pagefly.io"],
                [/gempages/i, "gempages.net"],
                [/klaviyo/i, "klaviyo.com"]
            ];

            const brand = r.kind === "app" &&
                brands.find(([pattern]) =>
                    pattern.test(r.title)
                );

            if (brand) {
                const img = document.createElement("img");

                img.alt = "";
                img.loading = "lazy";
                img.referrerPolicy = "no-referrer";

                img.src =
                    "https://www.google.com/s2/favicons?sz=128&domain=" +
                    encodeURIComponent(brand[1]);

                img.onload = () => {
                    cover.textContent = "";
                    cover.append(img);
                };

                img.onerror = () => img.remove();
            }

            const desc = node(
                "p",
                r.description,
                "academy-description"
            );

            desc.tabIndex = 0;

            a.append(
                cover,
                node("div", label(r.kind), "academy-kind"),
                node("h3", r.title),
                desc
            );

            if (r.link_url) {
                try {
                    const u = new URL(r.link_url);

                    if (u.protocol === "https:") {
                        const l = node(
                            "a",
                            tr("Բացել", "Open"),
                            "academy-link"
                        );

                        l.href = u.href;
                        l.target = "_blank";
                        l.rel = "noopener noreferrer";

                        a.append(l);
                    }
                } catch {}
            }

            if (r.storage_path) {
                const b = node(
                    "button",
                    tr("Բացել ֆայլը", "Open file")
                );

                b.onclick = async () => {
                    const { data, error: e } =
                        await db.storage
                            .from("academy-materials")
                            .createSignedUrl(r.storage_path, 60);

                    if (e) {
                        error(e);
                        return;
                    }

                    const link = node(
                        "a",
                        tr("Բացել ֆայլը", "Open file"),
                        "academy-link"
                    );

                    link.href = data.signedUrl;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                    b.replaceWith(link);
                };

                a.append(b);
            }

            if (me?.role === "admin") {
                a.append(node(
                    "p",
                    r.published
                        ? tr("Հրապարակված", "Published")
                        : tr("Սևագիր", "Draft"),
                    "academy-note"
                ));

                const b = node(
                    "button",
                    r.published
                        ? tr("Թաքցնել", "Unpublish")
                        : tr("Հրապարակել", "Publish")
                );

                b.onclick = async () => {
                    b.disabled = true;

                    const { error: e } =
                        await db.from("academy_materials")
                            .update({
                                published: !r.published
                            })
                            .eq("id", r.id);

                    if (e) {
                        error(e);
                        b.disabled = false;
                    } else {
                        await refresh();
                    }
                };

                a.append(b);
            }

            target.append(a);
        });
    }

    $("material-search").oninput = draw;

    // ADMIN REGISTRATION REQUESTS

    async function loadRequests(cohorts, token) {
        if (me?.role !== "admin") return;

        const { data, error: e } = await db
            .from("academy_registration_requests")
            .select(
                "user_id,email,full_name,status,created_at"
            )
            .order("created_at", { ascending: false });

        if (token !== epoch || me?.role !== "admin") return;

        $("registration-panel")?.remove();

        const panel = node(
            "section", null, "academy-item"
        );

        panel.id = "registration-panel";

        panel.append(node(
            "h2",
            tr("📩 Գրանցման հայտեր", "📩 Registration requests")
        ));

        $("academy-admin").prepend(panel);

        if (e) {
            panel.append(node(
                "p",
                tr(
                    "Հայտերը չհաջողվեց բեռնել։",
                    "Could not load requests."
                )
            ));
            console.error(e);
            return;
        }

        const requests = data || [];

        const pending = requests.filter(
            r => r.status === "pending"
        );

        panel.append(node(
            "p",
            tr(
                "Սպասող հայտեր՝ " + pending.length,
                "Pending requests: " + pending.length
            )
        ));

        const states = {
            pending: ["🟡 Սպասում է", "🟡 Pending"],
            approved: ["🟢 Հաստատված", "🟢 Approved"],
            rejected: ["🔴 Մերժված", "🔴 Rejected"]
        };

        if (!requests.length) {
            panel.append(node(
                "p",
                tr("Գրանցման հայտեր չկան։", "No requests yet.")
            ));
        }

        for (const state of [
            "pending", "approved", "rejected"
        ]) {
            const group = requests.filter(
                r => r.status === state
            );

            if (!group.length) continue;

            panel.append(node(
                "h3",
                tr(...states[state]) + " (" + group.length + ")"
            ));

            for (const r of group) {
                const card = node(
                    "article", null, "academy-item"
                );

                card.append(
                    node(
                        "h3",
                        r.full_name || tr(
                            "Անունը նշված չէ",
                            "Name not provided"
                        )
                    ),
                    node("p", r.email),
                    node(
                        "p",
                        new Date(r.created_at)
                            .toLocaleString("hy-AM", {
                                timeZone: "Asia/Yerevan"
                            })
                    )
                );

                if (r.status === "pending") {
                    const select = node("select");

                    const placeholder = node(
                        "option",
                        tr("Ընտրեք խումբը", "Select cohort")
                    );

                    placeholder.value = "";
                    select.append(placeholder);

                    for (const c of cohorts) {
                        const option = node("option", c.name);
                        option.value = c.id;
                        select.append(option);
                    }

                    const approve = node(
                        "button",
                        tr("✓ Հաստատել", "✓ Approve")
                    );

                    const reject = node(
                        "button",
                        tr("✕ Մերժել", "✕ Reject")
                    );

                    approve.type = "button";
                    reject.type = "button";

                    const feedback = node("p", "");

                    approve.onclick = async () => {
                        if (!select.value) {
                            feedback.textContent = tr(
                                "Նախ ընտրեք ուսանողի խումբը։",
                                "Select a cohort first."
                            );
                            return;
                        }

                        if (!confirm(tr(
                            "Հաստատե՞լ այս ուսանողի հասանելիությունը։",
                            "Approve this student's access?"
                        ))) return;

                        approve.disabled = true;
                        reject.disabled = true;

                        try {
                            const existing = await db
                                .from("academy_members")
                                .select("id,role,active")
                                .eq("email", r.email)
                                .maybeSingle();

                            if (existing.error) {
                                throw existing.error;
                            }

                            if (existing.data) {
                                if (
                                    existing.data.role !== "student" ||
                                    !existing.data.active
                                ) {
                                    throw new Error(
                                        "Existing member requires manual review."
                                    );
                                }
                            } else {
                                const added = await db
                                    .from("academy_members")
                                    .insert({
                                        email: r.email,
                                        display_name: r.full_name,
                                        role: "student",
                                        cohort_id: select.value,
                                        active: true
                                    });

                                if (added.error) throw added.error;
                            }

                            const updated = await db
                                .from("academy_registration_requests")
                                .update({ status: "approved" })
                                .eq("user_id", r.user_id)
                                .eq("status", "pending")
                                .select("user_id")
                                .single();

                            if (updated.error) {
                                throw updated.error;
                            }

                            await refresh();

                        } catch (err) {
                            console.error(err);

                            feedback.textContent = tr(
                                "Հաստատումը ամբողջությամբ չկատարվեց։ Ստուգեք ուսանողների ցանկը և հայտի կարգավիճակը։",
                                "Approval was not fully completed. Check the member list and request status."
                            );

                            approve.disabled = false;
                            reject.disabled = false;
                        }
                    };

                    reject.onclick = async () => {
                        if (!confirm(tr(
                            "Մերժե՞լ այս գրանցման հայտը։",
                            "Reject this registration request?"
                        ))) return;

                        approve.disabled = true;
                        reject.disabled = true;

                        try {
                            const existing = await db
                                .from("academy_members")
                                .select("id")
                                .eq("email", r.email)
                                .maybeSingle();

                            if (existing.error) {
                                throw existing.error;
                            }

                            if (existing.data) {
                                throw new Error(
                                    "Existing member requires manual review."
                                );
                            }

                            const result = await db
                                .from("academy_registration_requests")
                                .update({ status: "rejected" })
                                .eq("user_id", r.user_id)
                                .eq("status", "pending")
                                .select("user_id")
                                .single();

                            if (result.error) throw result.error;

                            await refresh();

                        } catch (err) {
                            console.error(err);

                            feedback.textContent = tr(
                                "Հայտը չհաջողվեց մերժել։ Ստուգեք ուսանողների ցանկը։",
                                "Could not reject. Check the member list."
                            );

                            approve.disabled = false;
                            reject.disabled = false;
                        }
                    };

                    card.append(
                        select, approve, reject, feedback
                    );
                }

                panel.append(card);
            }
        }
    }

    // DASHBOARD AND ACCESS CONTROL

    async function refresh() {
        const token = ++epoch;

        clear();

        $("academy-login").hidden = recovery;
        $("academy-recovery").hidden = !recovery;

        if (recovery) return;

        const { data: { session } } =
            await db.auth.getSession();

        if (token !== epoch || !session) return;

        const { data: { user }, error: e } =
            await db.auth.getUser();

        if (token !== epoch) return;

        if (e || !user?.email_confirmed_at) {
            status(
                "Հաստատեք Ձեր էլ․ հասցեն։",
                "Verify your email.",
                true
            );
            return;
        }

        const res = await db
            .from("academy_members")
            .select(
                "id,email,display_name,role,active,cohort_id"
            )
            .eq("email", user.email.toLowerCase())
            .maybeSingle();

        if (token !== epoch) return;

        if (res.error) {
            error(res.error);
            return;
        }

        if (!res.data?.active) {
            status(
                "Ձեր հասանելիությունը դեռ հաստատված չէ։ Խնդրում ենք սպասել ադմինիստրատորի հաստատմանը։",
                "Your access is not approved yet. Please wait for administrator approval."
            );
            return;
        }

        me = res.data;

        const result = await db
            .from("academy_materials")
            .select(
                "id,kind,title,description,link_url,storage_path,published,sort_order"
            )
            .order("sort_order")
            .order("title");

        if (token !== epoch) return;

        if (result.error) {
            error(result.error);
            return;
        }

        rows = result.data || [];

        $("academy-login").hidden = true;
        $("academy-dashboard").hidden = false;

        $("academy-welcome").textContent =
            tr("Բարի գալուստ, ", "Welcome, ") +
            (me.display_name || user.email);

        status("", "");
        draw();

        if (me.role === "admin") {
            const cohorts = await db
                .from("academy_cohorts")
                .select("id,name");

            const members = await db
                .from("academy_members")
                .select("id,display_name,email,active,role")
                .eq("role", "student")
                .order("display_name");

            if (token !== epoch) return;

            $("academy-admin").hidden = false;
            if (window.mountGiftAdmin) window.mountGiftAdmin(db, $("academy-admin"));

            for (const c of cohorts.data || []) {
                const o = node("option", c.name);
                o.value = c.id;
                $("member-cohort").append(o);
            }

            for (const m of members.data || []) {
                const row = node(
                    "div", null, "academy-item"
                );

                row.append(node(
                    "p",
                    m.display_name + " · " + m.email
                ));

                const b = node(
                    "button",
                    m.active
                        ? tr("Անջատել", "Deactivate")
                        : tr("Ակտիվացնել", "Activate")
                );

                b.onclick = async () => {
                    const { error: e } = await db
                        .from("academy_members")
                        .update({ active: !m.active })
                        .eq("id", m.id);

                    if (e) error(e);
                    else refresh();
                };

                row.append(b);
                $("member-list").append(row);
            }

            await loadRequests(
                cohorts.data || [],
                token
            );
        }
    }

    // MANUAL MEMBER MANAGEMENT

    $("member-form").onsubmit = async e => {
        e.preventDefault();

        if (me?.role !== "admin") return;

        const { error: x } = await db
            .from("academy_members")
            .insert({
                email: $("member-email")
                    .value.trim().toLowerCase(),
                display_name: $("member-name").value.trim(),
                cohort_id: $("member-cohort").value || null,
                role: "student",
                active: true
            });

        if (x) {
            error(x);
        } else {
            $("member-form").reset();
            refresh();
        }
    };

    db.auth.onAuthStateChange(event => {
        if (event === "PASSWORD_RECOVERY") {
            recovery = true;
        }

        setTimeout(() => refresh().catch(error), 0);
    });

    $("language")?.addEventListener("click", () => {
        setTimeout(() => {
            nameLabel.textContent = tr(
                "Անուն և ազգանուն",
                "Full name"
            );

            nameInput.placeholder = tr(
                "Միայն նոր գրանցման համար",
                "For new registration only"
            );

            if (me) refresh().catch(error);
        }, 0);
    });

    refresh().catch(error);
})();

