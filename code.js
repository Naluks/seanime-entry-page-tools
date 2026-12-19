/// <reference path="./plugin.d.ts" />
/// <reference path="./app.d.ts" />
/// <reference path="./core.d.ts" />

// Entry Page Tools for Seanime
// Watch / Continue button with auto-picked torrent, AniList entry menu, rewatch tracking,
// hide watched episodes and newest first. Everything is explained in the README.

function init() {
    // ------------------------------------------------------------------ rewatch engine
    // Seanime never updates the progress of an episode you have already seen, so it never starts a rewatch
    // and never counts one. This engine does it (see README). The same code runs in Check Watched Episodes,
    // so both plugins can be installed together: a shared lock makes sure each step happens only once.

    // Hook callbacks run in their own VM and cannot use the functions of this file: each one is self-contained.

    // Last episode of a rewatch: remember the rewatch count before Seanime marks the anime Completed ...
    $app.onPreUpdateEntryProgress((e) => {
        try {
            let entry = null
            const collection = $anilist.getAnimeCollection(false)
            const lists = (collection && collection.MediaListCollection && collection.MediaListCollection.lists) || []
            for (let i = 0; i < lists.length && !entry; i++) {
                const entries = lists[i].entries || []
                for (let j = 0; j < entries.length; j++) {
                    if (entries[j].media && entries[j].media.id === Number(e.mediaId)) {
                        entry = entries[j]
                        break
                    }
                }
            }
            const total = Number(e.totalCount) || 0
            if (entry && String(entry.status) === "REPEATING" && total > 0 && Number(e.progress) >= total) {
                const key = "rewatch.finish." + Number(e.mediaId)
                const existing = $store.get(key)
                if (!existing || Date.now() - Number(existing.at || 0) > 60000) {
                    $store.set(key, { repeat: Number(entry.repeat) || 0, at: Date.now() })
                }
            }
        }
        catch (err) {
            console.error("entry-page-tools: rewatch check failed", err)
        }
        e.next()
    })

    // ... and add one to AniList's rewatch counter once the update went through
    $app.onPostUpdateEntryProgress((e) => {
        try {
            const key = "rewatch.finish." + Number(e.mediaId)
            const flag = $store.get(key)
            if (flag && flag.at && Date.now() - Number(flag.at) < 60000) {
                $store.set(key, null)
                $anilist.updateEntryRepeat(Number(e.mediaId), (Number(flag.repeat) || 0) + 1)
                $anilist.refreshAnimeCollection()
                console.log("entry-page-tools: rewatch counted for " + Number(e.mediaId))
            }
        }
        catch (err) {
            console.error("entry-page-tools: could not count the rewatch", err)
        }
        e.next()
    })

    $ui.register((ctx) => {
        // The UI runs in its own VM: it cannot see the functions above, so it has its own copy
        function collectionEntry(id) {
            try {
                const collection = $anilist.getAnimeCollection(false)
                const lists = (collection && collection.MediaListCollection && collection.MediaListCollection.lists) || []
                for (let i = 0; i < lists.length; i++) {
                    const entries = lists[i].entries || []
                    for (let j = 0; j < entries.length; j++) {
                        if (entries[j].media && entries[j].media.id === id) return entries[j]
                    }
                }
            }
            catch (e) {
                console.error("entry-page-tools: could not read the collection", e)
            }
            return null
        }

        function takeLock(key, ms) {
            const k = "rewatch.lock." + key
            const last = Number($store.get(k) || 0)
            if (last && Date.now() - last < ms) return false
            $store.set(k, Date.now())
            return true
        }

        function refreshSoon(ctxLike) {
            const run = () => {
                try {
                    $anilist.refreshAnimeCollection()
                }
                catch (e) {
                    console.warn("entry-page-tools: could not refresh the collection", e)
                }
            }
            if (ctxLike) ctxLike.setTimeout(run, 400)
            else run()
        }


        // This function runs inside the page (not in the plugin): it is sent to the page as text
        function eptClient() {
                    var VERSION = "1.5.1"
                    if (window.__eptClient === VERSION) return
                    if (typeof window.__eptDispose === "function") {
                        try {
                            window.__eptDispose()
                        } catch (e) {
                            // nothing to stop
                        }
                    }
                    Array.prototype.forEach.call(document.querySelectorAll("[data-ept-style]"), function (el) { el.remove() })
                    window.__eptClient = VERSION

                    var CSS =
                        ".eptm-lists{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}" +
                        ".eptm-lists-btn{height:2.25rem;padding:0 .8rem;border-radius:.5rem;border:1px solid rgba(255,255,255,.14);" +
                        "background:rgba(255,255,255,.06);color:#e4e4e7;font-size:.8rem;cursor:pointer;white-space:nowrap}" +
                        ".eptm-lists-btn:hover{background:rgba(255,255,255,.12)}" +
                        ".eptm-lists-pop{position:absolute;bottom:calc(100% + .4rem);left:50%;transform:translateX(-50%);min-width:12rem;max-width:20rem;" +
                        "max-height:13rem;overflow:auto;background:#0c0c0f;border:1px solid rgba(255,255,255,.14);border-radius:.6rem;padding:.3rem;" +
                        "z-index:100;box-shadow:0 8px 24px rgba(0,0,0,.6)}" +
                        ".eptm-lists-pop[hidden]{display:none}" +
                        ".eptm-lists-row{display:flex;align-items:center;gap:.5rem;padding:.4rem .5rem;border-radius:.4rem;cursor:pointer;font-size:.85rem;color:#e4e4e7}" +
                        ".eptm-lists-row:hover{background:rgba(255,255,255,.08)}" +
                        ".eptm-m .eptm-lists-row input{width:1rem;height:1rem;padding:0;border:0;background:transparent;accent-color:#6152df;cursor:pointer;-webkit-appearance:checkbox;appearance:auto}" +
                        ".eptm-m-back{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:1rem}" +
                        ".eptm-m{position:relative;width:min(44rem,100%);box-sizing:border-box;background:#0b0b0e;border:1px solid rgba(255,255,255,.1);border-radius:1rem;" +
                        "padding:1.5rem;box-shadow:0 20px 60px rgba(0,0,0,.7);color:#e4e4e7;max-height:96vh;overflow:visible}" +
                        ".eptm-m-title{font-size:1.25rem;font-weight:600;color:#d4d4d8;margin:0 2.5rem 1.1rem 0;line-height:1.3}" +
                        ".eptm-m-x{position:absolute;top:1rem;right:1rem;width:2rem;height:2rem;border:0;border-radius:.5rem;background:transparent;color:#a1a1aa;cursor:pointer;font-size:1.3rem;line-height:1}" +
                        ".eptm-m-x:hover{background:rgba(255,255,255,.08);color:#fff}" +
                        ".eptm-m-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}" +
                        "@media (max-width:560px){.eptm-m-grid{grid-template-columns:minmax(0,1fr)}}" +
                        ".eptm-m-field label{display:block;font-weight:600;font-size:.85rem;margin-bottom:.35rem;color:#e4e4e7}" +
                        ".eptm-m input,.eptm-m select{width:100%;height:2.6rem;box-sizing:border-box;background:#101013;color:#e4e4e7;" +
                        "border:1px solid rgba(255,255,255,.14);border-radius:.55rem;padding:0 .75rem;font-size:.9rem;color-scheme:dark;outline:none}" +
                        ".eptm-m input:focus,.eptm-m select:focus{border-color:#6152df}" +
                        ".eptm-m-foot{position:relative;display:flex;justify-content:space-between;align-items:center;margin-top:1.25rem;min-height:2.5rem}" +
                        ".eptm-m-del{width:2.4rem;height:2.4rem;border-radius:9999px;border:0;background:rgba(255,255,255,.08);color:#f87171;cursor:pointer;font-size:.8rem;font-weight:700;padding:0}" +
                        ".eptm-m-del.eptm-sure{width:auto;padding:0 .9rem;background:#7f1d1d;color:#fff}" +
                        ".eptm-m-save{height:2.4rem;padding:0 1.2rem;border-radius:.55rem;border:0;background:#4f3fb9;color:#fff;font-weight:600;cursor:pointer;font-size:.9rem}" +
                        ".eptm-m-save:hover{background:#5b4ac9}" +
                        ".eptm-m-save[disabled]{opacity:.55;cursor:default}" +
                        ".eptm-m-err{color:#f87171;font-size:.8rem;margin-top:.6rem;min-height:1rem}"

                    var style = document.createElement("style")
                    style.setAttribute("data-ept-style", "")
                    style.textContent = CSS
                    document.head.appendChild(style)
                    var barStyle = document.createElement("style")
                    barStyle.setAttribute("data-ept-style", "")
                    barStyle.textContent =
                        ".ept-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;height:2.5rem;border-radius:.5rem;cursor:pointer;user-select:none;font-weight:600;font-size:.9rem;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.12);transition:background .12s,opacity .12s}" +
                        ".ept-btn:hover{background:rgba(255,255,255,.2)}" +
                        ".ept-main{padding:0 1rem;background:#6152df;border-color:#6152df}.ept-main:hover{background:#7466ee}" +
                        ".ept-main.ept-off{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.1);color:rgba(255,255,255,.55);cursor:default}" +
                        ".ept-main.ept-busy{opacity:.6;cursor:progress}" +
                        ".ept-off2{opacity:.35;cursor:not-allowed}.ept-icon{width:2.5rem}.ept-icon.ept-on{background:rgba(97,82,223,.45);border-color:#6152df}"
                    document.head.appendChild(barStyle)

                    var requestCounter = 0

                    // Every message gets its own number, so the plugin can ignore a message it already handled
                    function ask(act, id, payload, done) {
                        var bridge = document.querySelector("[data-ept-bridge]")
                        if (!bridge) {
                            done(null)
                            return
                        }
                        var rid = Date.now() + "-" + (++requestCounter)
                        bridge.setAttribute("data-act", act)
                        bridge.setAttribute("data-mid", String(id))
                        bridge.setAttribute("data-payload", JSON.stringify(payload || {}))
                        bridge.setAttribute("data-rid", rid)
                        bridge.setAttribute("data-seq", rid)
                        bridge.click()
                        var waited = 0
                        var poll = setInterval(function () {
                            waited += 120
                            var b = document.querySelector("[data-ept-bridge]")
                            if (b && b.getAttribute("data-rrid") === rid) {
                                clearInterval(poll)
                                var res = null
                                try {
                                    res = JSON.parse(b.getAttribute("data-res") || "null")
                                } catch (e) {
                                    res = null
                                }
                                done(res)
                            } else if (waited > 20000) {
                                clearInterval(poll)
                                done(null)
                            }
                        }, 120)
                    }

                    // ---------------------------------------------------------------- the menu


                    var STATUS_LIST = [
                        ["CURRENT", "Watching"],
                        ["PLANNING", "Planning"],
                        ["PAUSED", "Paused"],
                        ["COMPLETED", "Completed"],
                        ["DROPPED", "Dropped"],
                        ["REPEATING", "Repeating"],
                    ]

                    function closeMenu() {
                        var open = document.querySelector(".eptm-m-back")
                        if (open) open.remove()
                        document.removeEventListener("keydown", onKey, true)
                    }

                    function onKey(e) {
                        if (e.key === "Escape") {
                            e.stopPropagation()
                            closeMenu()
                        }
                    }

                    function openMenu(info) {
                        closeMenu()
                        var id = info.id
                        var list = info.status && info.status !== "NONE"
                            ? { status: info.status, score: info.score, progress: info.progress }
                            : null
                        var title = info.title || "Anime"

                        var back = document.createElement("div")
                        back.className = "eptm-m-back"
                        var statusOptions = STATUS_LIST.map(function (s) {
                            return '<option value="' + s[0] + '">' + s[1] + "</option>"
                        }).join("")
                        back.innerHTML =
                            '<div class="eptm-m" role="dialog" aria-label="AniList">' +
                            '<button type="button" class="eptm-m-x" title="Close">&times;</button>' +
                            '<div class="eptm-m-title"></div>' +
                            '<div class="eptm-m-grid">' +
                            '<div class="eptm-m-field"><label>Status</label><select data-f="status">' + statusOptions + "</select></div>" +
                            '<div class="eptm-m-field"><label>Score</label><input data-f="score" type="number" min="0" max="10" step="0.1"></div>' +
                            '<div class="eptm-m-field"><label>Progress</label><input data-f="progress" type="number" min="0" step="1"></div>' +
                            '<div class="eptm-m-field"><label>Start date</label><input data-f="started" type="date"></div>' +
                            '<div class="eptm-m-field"><label>Completion date</label><input data-f="completed" type="date"></div>' +
                            '<div class="eptm-m-field"><label>Total rewatches</label><input data-f="repeat" type="number" min="0" step="1"></div>' +
                            "</div>" +
                            '<div class="eptm-m-foot">' +
                            '<button type="button" class="eptm-m-del" title="Remove from my list" style="visibility:hidden">&#128465;</button>' +
                            '<div class="eptm-lists" style="display:none"><button type="button" class="eptm-lists-btn">Custom lists</button><div class="eptm-lists-pop" hidden></div></div>' +
                            '<button type="button" class="eptm-m-save" disabled>Save</button>' +
                            "</div>" +
                            '<div class="eptm-m-err"></div>' +
                            "</div>"
                        document.body.appendChild(back)

                        var panel = back.querySelector(".eptm-m")
                        var field = function (name) { return panel.querySelector('[data-f="' + name + '"]') }
                        panel.querySelector(".eptm-m-title").textContent = title
                        field("status").value = list && list.status ? String(list.status) : "PLANNING"
                        field("score").value = list && list.score > 0 ? String(Math.round(list.score) / 10) : ""
                        field("progress").value = list && list.progress ? String(list.progress) : "0"
                        field("repeat").value = "0"

                        var saveBtn = panel.querySelector(".eptm-m-save")
                        var delBtn = panel.querySelector(".eptm-m-del")
                        var err = panel.querySelector(".eptm-m-err")
                        var box = panel.querySelector(".eptm-lists")
                        var listBtn = panel.querySelector(".eptm-lists-btn")
                        var pop = panel.querySelector(".eptm-lists-pop")
                        var names = []
                        var selected = {}
                        var entryId = 0
                        var loaded = false

                        function label() {
                            var n = names.filter(function (name) { return selected[name] }).length
                            listBtn.textContent = n ? "Custom lists (" + n + ")" : "Custom lists"
                        }

                        function fillLists() {
                            pop.innerHTML = ""
                            names.forEach(function (name) {
                                var row = document.createElement("label")
                                row.className = "eptm-lists-row"
                                var input = document.createElement("input")
                                input.type = "checkbox"
                                input.checked = !!selected[name]
                                input.addEventListener("change", function () {
                                    selected[name] = input.checked
                                    label()
                                })
                                var text = document.createElement("span")
                                text.textContent = name
                                row.appendChild(input)
                                row.appendChild(text)
                                pop.appendChild(row)
                            })
                            label()
                        }

                        listBtn.addEventListener("click", function (e) {
                            e.stopPropagation()
                            pop.hidden = !pop.hidden
                        })
                        panel.addEventListener("click", function (e) {
                            if (!box.contains(e.target)) pop.hidden = true
                        })
                        back.addEventListener("mousedown", function (e) {
                            if (e.target === back) closeMenu()
                        })
                        panel.querySelector(".eptm-m-x").addEventListener("click", closeMenu)
                        panel.addEventListener("keydown", function (e) {
                            if (e.key !== "Escape") e.stopPropagation()
                        })
                        document.addEventListener("keydown", onKey, true)

                        // The exact entry and the custom lists come from AniList, through the plugin
                        ask("load", id, {}, function (res) {
                            if (!document.body.contains(back)) return
                            if (res && res.ok) {
                                loaded = true
                                entryId = res.entryId || 0
                                names = res.names || []
                                ;(res.lists || []).forEach(function (name) { selected[name] = true })
                                if (res.found) {
                                    field("status").value = res.status || field("status").value
                                    field("score").value = res.score ? String(res.score / 10) : ""
                                    field("progress").value = String(res.progress || 0)
                                    field("started").value = res.started || ""
                                    field("completed").value = res.completed || ""
                                    field("repeat").value = String(res.repeat || 0)
                                }
                                if (names.length) {
                                    fillLists()
                                    box.style.display = ""
                                }
                                if (res.found) delBtn.style.visibility = "visible"
                            }
                            saveBtn.disabled = false
                        })
                        // Do not wait forever when the plugin cannot answer
                        setTimeout(function () { saveBtn.disabled = false }, 4000)

                        function failed(message) {
                            err.textContent = message || "Something went wrong."
                            saveBtn.disabled = false
                            saveBtn.textContent = "Save"
                        }

                        saveBtn.addEventListener("click", function () {
                            err.textContent = ""
                            var score = Math.max(0, Math.min(10, Number(String(field("score").value).replace(",", ".")) || 0))
                            var progress = Math.max(0, parseInt(field("progress").value, 10) || 0)
                            var repeat = Math.max(0, parseInt(field("repeat").value, 10) || 0)
                            var payload = {
                                loaded: loaded,
                                status: field("status").value || "PLANNING",
                                score: Math.round(score * 10),
                                progress: progress,
                                repeat: repeat,
                                started: field("started").value || "",
                                completed: field("completed").value || "",
                                lists: names.filter(function (name) { return selected[name] }),
                                hasLists: names.length > 0,
                            }
                            saveBtn.disabled = true
                            saveBtn.textContent = "Saving..."
                            ask("save", id, payload, function (res) {
                                if (!res || !res.ok) {
                                    failed(res && res.error ? res.error : "Could not save. Is the plugin running?")
                                    return
                                }
                                closeMenu()
                            })
                        })

                        var sureTimer = null
                        delBtn.addEventListener("click", function () {
                            if (!delBtn.classList.contains("eptm-sure")) {
                                delBtn.classList.add("eptm-sure")
                                delBtn.textContent = "Remove? Click again"
                                sureTimer = setTimeout(function () {
                                    delBtn.classList.remove("eptm-sure")
                                    delBtn.innerHTML = "&#128465;"
                                }, 3000)
                                return
                            }
                            clearTimeout(sureTimer)
                            delBtn.disabled = true
                            ask("delete", id, { entryId: entryId }, function (res) {
                                if (!res || !res.ok) {
                                    delBtn.disabled = false
                                    failed(res && res.error ? res.error : "Could not remove it.")
                                    return
                                }
                                closeMenu()
                            })
                        })
                    }


                    function onClick(e) {
                        var t = e.target && e.target.closest ? e.target.closest("[data-ept-act]") : null
                        if (!t) return
                        e.preventDefault()
                        e.stopPropagation()
                        var act = t.getAttribute("data-ept-act")
                        var id = t.getAttribute("data-id")
                        if (act === "edit") {
                            openMenu({
                                id: id,
                                status: t.getAttribute("data-st") || "NONE",
                                progress: parseInt(t.getAttribute("data-pr"), 10) || 0,
                                score: parseInt(t.getAttribute("data-sc"), 10) || 0,
                                title: t.getAttribute("data-ti") || "",
                            })
                            return
                        }
                        if (act === "continue") {
                            if (t.getAttribute("data-busy") || t.classList.contains("ept-off")) return
                            t.setAttribute("data-busy", "1")
                            t.classList.add("ept-busy")
                            // Press the episode card of the page itself: Seanime then starts it the way you set it up
                            // (native player, external player, link, local file or online stream, auto-select included)
                            var want = parseInt(t.getAttribute("data-ep"), 10) || 1
                            var found = null
                            var all = document.querySelectorAll("[data-episode-card][data-media-id=\"" + id + "\"],[data-episode-grid-item][data-media-id=\"" + id + "\"]")
                            for (var q = 0; q < all.length && !found; q++) {
                                if (parseInt(all[q].getAttribute("data-progress-number"), 10) === want) found = all[q]
                            }
                            for (var q2 = 0; q2 < all.length && !found; q2++) {
                                if (parseInt(all[q2].getAttribute("data-episode-number"), 10) === want) found = all[q2]
                            }
                            if (found) {
                                var inner = found.hasAttribute("data-episode-grid-item") ? found.querySelector("[data-episode-grid-item-image-container]") : null
                                ;(inner || found).click()
                                setTimeout(function () {
                                    t.removeAttribute("data-busy")
                                    t.classList.remove("ept-busy")
                                }, 2500)
                                return
                            }
                            ask("continue", id, { ep: want }, function () {
                                setTimeout(function () {
                                    t.removeAttribute("data-busy")
                                    t.classList.remove("ept-busy")
                                }, 1500)
                            })
                            return
                        }
                        ask("toggle", id, { key: act }, function () {})
                    }
                    document.addEventListener("click", onClick, true)

                    // "You watched every episode" message (with a countdown while the anime is still airing)
                    function fmtLeft(sec) {
                        if (sec < 0) sec = 0
                        var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), x = Math.floor(sec % 60)
                        var parts = []
                        if (d) parts.push(d + "d")
                        if (d || h) parts.push(h + "h")
                        parts.push(m + "m")
                        if (!d) parts.push(x + "s")
                        return parts.join(" ")
                    }
                    function tickMsg() {
                        try {
                            var src = document.querySelector("[data-ept-msg]")
                            var box = document.getElementById("ept-allwatched")
                            if (!src) { if (box) box.remove(); return }
                            if (!box) {
                                // The library episode list has its own stack; the torrent / debrid streaming tabs do not, so fall back to the episode cards, then to the button row
                                var host = document.querySelector("[data-episode-list-stack]")
                                var before = null
                                var after = null
                                // the streaming tabs: the message goes right under the Auto-select row, where the episodes would start
                                if (!host) after = document.querySelector("[data-torrent-stream-page-content-actions-container],[data-debrid-stream-page-content-actions-container]")
                                // anime that are not in the library show a "Not yet released" / "Not in your library" heading instead of the episodes
                                if (!host && !after) {
                                    var heads = document.querySelectorAll("h4,h5")
                                    for (var hI = 0; hI < heads.length; hI++) {
                                        if (/^\s*(Not yet released|Not in )/i.test(heads[hI].textContent || "")) { after = heads[hI]; break }
                                    }
                                }
                                if (!host && !after) host = document.querySelector("[data-episode-section-stack]")
                                if (!host && !after) {
                                    var card = document.querySelector("[data-episode-grid-item],[data-episode-card]")
                                    if (card && card.parentElement && card.parentElement.parentElement) { host = card.parentElement.parentElement; before = card.parentElement }
                                }
                                var row = document.querySelector("[data-ept-bar]")
                                if (!host && !after && !row) return
                                box = document.createElement("div")
                                box.id = "ept-allwatched"
                                box.style.cssText = "padding:1.1rem 1.25rem;border-radius:.8rem;background:rgba(97,82,223,.14);border:1px solid rgba(97,82,223,.45);color:#e4e4e7;font-size:.95rem;line-height:1.5;margin:.75rem 0"
                                if (after) after.insertAdjacentElement("afterend", box)
                                else if (host) host.insertBefore(box, before || host.firstChild)
                                else (row.closest("[data-anime-meta-section-buttons-row]") || row).insertAdjacentElement("afterend", box)
                            }
                            var kind = src.getAttribute("data-kind")
                            var html
                            if (kind === "finished") html = "<b>You watched every episode.</b>"
                            else if (kind === "unreleased") {
                                var at0 = Number(src.getAttribute("data-at")) || 0
                                html = "<b>No episodes have been released yet.</b>" + (at0 ? " Episode " + (src.getAttribute("data-ep") || 1) + " in <b>" + fmtLeft(at0 - Date.now() / 1000) + "</b>" : " No date announced yet.")
                            }
                            else {
                                var at = Number(src.getAttribute("data-at")) || 0
                                var ep = src.getAttribute("data-ep")
                                var left = at ? at - Date.now() / 1000 : 0
                                html = "<b>You watched every available episode.</b>" + (at ? " Episode " + ep + " releases in <b>" + fmtLeft(left) + "</b>" : "")
                            }
                            if (box.innerHTML !== html) box.innerHTML = html
                        } catch (e) {}
                    }
                    var msgTimer = setInterval(tickMsg, 1000)
                    tickMsg()


                    // ---- Skip opening / ending buttons of the native player: bigger, always on the right, Hayase-like, with settings in the player Preferences
                    var DEFAULT_PAT = "^intro,intro$,opening,^op\\d*\\b,ending,^ed\\d*\\b,outro,credits,recap"
                    var SK = { size: 1, pos: "bottom-right", show: "always", offset: 7, chap: "on", pat: DEFAULT_PAT, managed: "", key: "Tab" }
                    try { var sv = JSON.parse(localStorage.getItem("ept-skip") || "{}"); for (var k in sv) SK[k] = sv[k] } catch (e) {}
                    function skSave() { try { localStorage.setItem("ept-skip", JSON.stringify(SK)) } catch (e) {} }
                    var skStyle = document.createElement("style")
                    skStyle.setAttribute("data-ept-style", "")
                    document.head.appendChild(skStyle)
                    var ARROW = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'><path d='M5 5v14l8-7zM13 5v14l8-7z'/></svg>\")"
                    function skApply() {
                        var pos = SK.pos === "middle-right" ? "top:50%!important;bottom:auto!important;margin-top:-1.4rem;" : SK.pos === "top-right" ? "top:6rem!important;bottom:auto!important;" : "bottom:" + Number(SK.offset) + "rem!important;top:auto!important;"
                        var C = "[data-vc-element=\"skip-oped-button-container\"]"
                        skStyle.textContent =
                            C + "{display:block!important;left:auto!important;right:1.5rem!important;" + pos + "z-index:70!important;zoom:" + Number(SK.size) + ";animation:eptSkipIn .28s cubic-bezier(.2,.8,.2,1);transition:opacity .25s,transform .25s}" +
                            "@keyframes eptSkipIn{from{opacity:0;transform:translateX(1.2rem)}to{opacity:1;transform:none}}" +
                            C + " button{display:inline-flex!important;align-items:center;gap:.65rem;height:2.9rem;padding:0 1.25rem 0 1.1rem;border-radius:.75rem;" +
                            "background:rgba(12,12,16,.72)!important;color:#fff!important;border:1px solid rgba(255,255,255,.28)!important;" +
                            "backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);font-size:1rem!important;font-weight:700!important;letter-spacing:.01em;" +
                            "box-shadow:0 8px 28px rgba(0,0,0,.55);transition:background .15s,transform .15s,border-color .15s}" +
                            C + " button::before{content:\"\";width:1.05rem;height:1.05rem;background:" + ARROW + " center/contain no-repeat;flex:none}" +
                            C + " button:hover{background:rgba(255,255,255,.92)!important;color:#0b0b0e!important;border-color:#fff!important;transform:scale(1.05)}" +
                            C + " button:hover::before{filter:invert(1)}" +
                            C + " button:active{transform:scale(.97)}" +
                            (SK.show === "move" ? "html:not([data-ept-skip-active]) " + C + "{opacity:0!important;pointer-events:none!important}" : "") +
                            (SK.show === "always" ? "html[data-ept-own-skip] " + C + "{display:none!important}" : "") +
                            "#ept-skipbtn{position:absolute;right:1.5rem;z-index:71;display:none;zoom:" + Number(SK.size) + ";" + pos.replace(/!important/g, "") + "}" +
                            "#ept-skipbtn.on{display:block;animation:eptSkipIn .28s cubic-bezier(.2,.8,.2,1)}" +
                            "#ept-skipbtn button{display:inline-flex;align-items:center;gap:.65rem;height:2.9rem;padding:0 1.25rem 0 1.1rem;border-radius:.75rem;cursor:pointer;" +
                            "background:rgba(12,12,16,.72);color:#fff;border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);" +
                            "font:700 1rem/1 inherit;letter-spacing:.01em;box-shadow:0 8px 28px rgba(0,0,0,.55);transition:background .15s,transform .15s,border-color .15s}" +
                            "#ept-skipbtn button::before{content:\"\";width:1.05rem;height:1.05rem;background:" + ARROW + " center/contain no-repeat;flex:none}" +
                            "#ept-skipbtn button:hover{background:rgba(255,255,255,.92);color:#0b0b0e;border-color:#fff;transform:scale(1.05)}" +
                            "#ept-skipbtn button:hover::before{filter:invert(1)}" +
                            "#ept-skipbtn small{opacity:.65;font-weight:600;font-size:.72rem;border:1px solid currentColor;border-radius:.3rem;padding:.1rem .3rem}"
                    }
                    var skTimer = null
                    function skActivity() {
                        document.documentElement.setAttribute("data-ept-skip-active", "")
                        clearTimeout(skTimer)
                        skTimer = setTimeout(function () { document.documentElement.removeAttribute("data-ept-skip-active") }, 3000)
                    }
                    document.addEventListener("mousemove", skActivity, true)
                    document.addEventListener("keydown", skActivity, true)
                    document.addEventListener("touchstart", skActivity, true)
                    skApply()

                    // Chapter names to skip: Seanime only skips a few names by default, so the broader list is added to its own "Extra Chapters to Skip" setting
                    var PREF_KEY = "sea-media-core-preferences"
                    function skChapters() {
                        try {
                            var raw = localStorage.getItem(PREF_KEY)
                            if (!raw) return
                            var prefs = JSON.parse(raw)
                            if (!prefs || typeof prefs !== "object") return
                            var cur = String(prefs.skipPatterns || "").split(",").map(function (x) { return x.trim() }).filter(Boolean)
                            var old = String(SK.managed || "").split(",").map(function (x) { return x.trim() }).filter(Boolean)
                            var next = cur.filter(function (x) { return old.indexOf(x) < 0 })
                            var mine = SK.chap === "on" ? String(SK.pat || "").split(",").map(function (x) { return x.trim() }).filter(Boolean) : []
                            mine = mine.filter(function (x) { try { new RegExp(x, "i"); return true } catch (e) { return false } })
                            mine.forEach(function (x) { if (next.indexOf(x) < 0) next.push(x) })
                            var text = next.join(",")
                            var managed = mine.join(",")
                            if (text === String(prefs.skipPatterns || "") && managed === String(SK.managed || "")) return
                            prefs.skipPatterns = text
                            var json = JSON.stringify(prefs)
                            localStorage.setItem(PREF_KEY, json)
                            SK.managed = managed
                            skSave()
                            // tell the player (it listens to this event for changes made elsewhere)
                            window.dispatchEvent(new StorageEvent("storage", { key: PREF_KEY, newValue: json, storageArea: localStorage }))
                        } catch (e) {}
                    }
                    var chapTimer = setInterval(skChapters, 4000)
                    skChapters()


                    // Own skip button and hotkey. Seanime only draws its skip button while the player controls are visible, so
                    // "Always show" needs a button of its own. The plugin sends the chapters and skip times of the episode.
                    var SKIPS = null
                    var skipsRaw = ""
                    var curSkip = null
                    function skReadSkips() {
                        try {
                            var b = document.querySelector("[data-ept-bridge]")
                            var raw = b ? b.getAttribute("data-skips") || "" : ""
                            if (raw === skipsRaw) return
                            skipsRaw = raw
                            SKIPS = raw ? JSON.parse(raw) : null
                        } catch (e) { SKIPS = null }
                    }
                    function skIntervals() {
                        var out = []
                        if (!SKIPS) return out
                        var res = []
                        String(SK.pat || DEFAULT_PAT).split(",").forEach(function (x) { x = x.trim(); if (!x) return; try { res.push(new RegExp(x, "i")) } catch (e) {} })
                        var ch = SKIPS.chapters || []
                        var hasOp = false, hasEd = false
                        ch.forEach(function (c, i) {
                            var end = c.e > c.s ? c.e : (ch[i + 1] ? ch[i + 1].s : 0)
                            if (!(end > c.s)) return
                            var name = String(c.t || "")
                            if (res.some(function (r) { return r.test(name) })) {
                                var ed = /ending|^ed\d*\b|outro|credits/i.test(name)
                                out.push({ s: c.s, e: end, label: /recap/i.test(name) ? "Recap" : ed ? "Ending" : "Opening" })
                                if (ed) hasEd = true; else hasOp = true
                            }
                        })
                        if (SKIPS.op && !hasOp) out.push({ s: SKIPS.op.s, e: SKIPS.op.e, label: "Opening" })
                        if (SKIPS.ed && !hasEd) out.push({ s: SKIPS.ed.s, e: SKIPS.ed.e, label: "Ending" })
                        return out
                    }
                    function skVideo() { return document.querySelector("video[data-vc-element=\"video\"]") }
                    function skOwnBtn(video) {
                        var b = document.getElementById("ept-skipbtn")
                        if (b) return b
                        var root = video && video.closest("[data-vc-element=\"inner-container\"]")
                        root = root && root.parentElement
                        if (!root) return null
                        b = document.createElement("div")
                        b.id = "ept-skipbtn"
                        b.innerHTML = "<button type=\"button\"><span></span><small></small></button>"
                        b.addEventListener("click", function (e) { e.stopPropagation(); skDoSkip() })
                        b.addEventListener("pointermove", function (e) { e.stopPropagation() })
                        root.appendChild(b)
                        return b
                    }
                    function skDoSkip() {
                        var v = skVideo()
                        if (!v || !curSkip) return false
                        v.currentTime = curSkip.e
                        return true
                    }
                    function skKeyLabel() { return SK.key === "off" ? "" : SK.key === "Enter" ? "Enter" : String(SK.key).toUpperCase() }
                    function skTick() {
                        skReadSkips()
                        var v = skVideo()
                        curSkip = null
                        if (v) {
                            var t = v.currentTime
                            var list = skIntervals()
                            for (var i = 0; i < list.length; i++) { if (t >= list[i].s - 0.3 && t < list[i].e - 1) { curSkip = list[i]; break } }
                        }
                        var show = !!curSkip && SK.show === "always"
                        var b = show ? skOwnBtn(v) : document.getElementById("ept-skipbtn")
                        if (b) {
                            if (show) {
                                b.firstChild.firstChild.textContent = "Skip " + curSkip.label
                                b.firstChild.lastChild.textContent = skKeyLabel()
                                b.firstChild.lastChild.style.display = skKeyLabel() ? "" : "none"
                            }
                            b.classList.toggle("on", show)
                        }
                        if (show) document.documentElement.setAttribute("data-ept-own-skip", "")
                        else document.documentElement.removeAttribute("data-ept-own-skip")
                    }
                    var skTickTimer = setInterval(skTick, 250)
                    function skKey(e) {
                        try {
                            if (SK.key === "off" || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
                            if (e.key !== SK.key && !(SK.key.length === 1 && e.key.toLowerCase() === SK.key.toLowerCase())) return
                            var t = e.target
                            if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return
                            if (!skVideo()) return
                            // the native button, when it is on screen, does exactly what it should
                            var nat = document.querySelector("[data-vc-element=\"skip-oped-button-container\"] button")
                            if (nat && nat.offsetParent !== null && !document.documentElement.hasAttribute("data-ept-own-skip")) { e.preventDefault(); e.stopPropagation(); nat.click(); return }
                            skTick()
                            if (skDoSkip()) { e.preventDefault(); e.stopPropagation() }
                        } catch (er) {}
                    }
                    document.addEventListener("keydown", skKey, true)


                    // a new tab in the player Preferences
                    function skSelect(label, key, options, hint) {
                        var wrap = document.createElement("div")
                        wrap.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.8rem 1rem;border:1px solid rgba(255,255,255,.1);border-radius:.7rem;background:rgba(255,255,255,.03)"
                        var l = document.createElement("div")
                        l.innerHTML = "<div style=\"font-weight:600;color:#e4e4e7\">" + label + "</div>" + (hint ? "<div style=\"font-size:.78rem;color:#a1a1aa\">" + hint + "</div>" : "")
                        var sel = document.createElement("select")
                        sel.style.cssText = "background:#000;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:.5rem;padding:.4rem .6rem;min-width:11rem;font:inherit"
                        options.forEach(function (o) {
                            var op = document.createElement("option")
                            op.value = String(o[0]); op.textContent = o[1]; op.style.cssText = "background:#000;color:#fff"
                            if (String(SK[key]) === String(o[0])) op.selected = true
                            sel.appendChild(op)
                        })
                        sel.addEventListener("change", function () { SK[key] = key === "size" || key === "offset" ? Number(sel.value) : sel.value; skSave(); skApply(); skChapters(); skActivity() })
                        wrap.appendChild(l); wrap.appendChild(sel)
                        return wrap
                    }
                    function skText(label, key, hint) {
                        var wrap = document.createElement("div")
                        wrap.style.cssText = "display:flex;flex-direction:column;gap:.5rem;padding:.8rem 1rem;border:1px solid rgba(255,255,255,.1);border-radius:.7rem;background:rgba(255,255,255,.03)"
                        var l = document.createElement("div")
                        l.innerHTML = "<div style=\"font-weight:600;color:#e4e4e7\">" + label + "</div>" + (hint ? "<div style=\"font-size:.78rem;color:#a1a1aa\">" + hint + "</div>" : "")
                        var inp = document.createElement("input")
                        inp.type = "text"
                        inp.value = String(SK[key] || "")
                        inp.style.cssText = "background:#000;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:.5rem;padding:.45rem .6rem;font:inherit;width:100%"
                        inp.addEventListener("change", function () { SK[key] = inp.value.trim() || DEFAULT_PAT; inp.value = SK[key]; skSave(); skChapters() })
                        var reset = document.createElement("div")
                        reset.textContent = "Reset to the default list"
                        reset.style.cssText = "font-size:.78rem;color:#a5b4fc;cursor:pointer;width:fit-content"
                        reset.addEventListener("click", function () { SK[key] = DEFAULT_PAT; inp.value = DEFAULT_PAT; skSave(); skChapters() })
                        wrap.appendChild(l); wrap.appendChild(inp); wrap.appendChild(reset)
                        return wrap
                    }
                    function skPanel() {
                        var p = document.createElement("div")
                        p.setAttribute("data-ept-skip-panel", "")
                        p.style.cssText = "display:flex;flex-direction:column;gap:.7rem;margin-top:1rem;max-width:42rem"
                        p.appendChild(skSelect("Size", "size", [[0.85, "Small"], [1, "Medium"], [1.25, "Large"], [1.5, "Extra large"]]))
                        p.appendChild(skSelect("Position", "pos", [["bottom-right", "Bottom right"], ["middle-right", "Right, middle"], ["top-right", "Top right"]]))
                        p.appendChild(skSelect("Height from the bottom", "offset", [[5, "Low"], [7, "Normal"], [9, "High"], [12, "Higher"]], "Only for the bottom right position"))
                        p.appendChild(skSelect("Visibility", "show", [["always", "Always show"], ["move", "Only when I move the mouse"]], "The skip buttons only appear during an opening or an ending"))
                        p.appendChild(skSelect("Skip hotkey", "key", [["Tab", "Tab"], ["s", "S"], ["Enter", "Enter"], ["]", "]"], ["off", "Off"]], "Press it during an opening or an ending to skip it"))
                        p.appendChild(skSelect("Find skippable chapters by name", "chap", [["on", "On"], ["off", "Off"]], "Adds the names below to Seanime's own skip list (General tab: Extra Chapters to Skip). Only works for videos that have chapters."))
                        p.appendChild(skText("Chapter names to skip", "pat", "Comma separated, each one is a regex that ignores capital letters"))
                        var note = document.createElement("div")
                        note.style.cssText = "font-size:.78rem;color:#a1a1aa"
                        note.textContent = "These settings apply instantly. They come from the Entry Page Tools plugin."
                        p.appendChild(note)
                        return p
                    }
                    function skTabs() {
                        try {
                            var list = document.querySelector("[role=dialog] [role=tablist]")
                            if (!list || list.textContent.indexOf("Keyboard Shortcuts") < 0 || list.querySelector("[data-ept-skip-tab]")) return
                            var tabs = list.querySelectorAll("[role=tab]")
                            var last = null
                    Array.prototype.forEach.call(tabs, function (t) {
                        if (last) return
                        var own = false
                        Array.prototype.forEach.call(t.attributes, function (a) { if (/^data-.*-tab$/.test(a.name)) own = true })
                        if (!own) last = t
                    })
                    if (!last) return
                    var tab = last.cloneNode(true)
                    Array.prototype.slice.call(tab.attributes).forEach(function (a) { if (/^data-.*-tab$/.test(a.name)) tab.removeAttribute(a.name) })
                            tab.setAttribute("data-ept-skip-tab", "")
                            tab.removeAttribute("id"); tab.removeAttribute("aria-controls")
                            tab.setAttribute("data-state", "inactive"); tab.setAttribute("aria-selected", "false")
                            tab.textContent = "Entry Page Tools"
                            list.appendChild(tab)
                            var hidden = null
                            function close() {
                                var pn = document.querySelector("[data-ept-skip-panel]")
                                if (pn) pn.remove()
                                if (hidden) { hidden.style.display = ""; hidden = null }
                                tab.setAttribute("data-state", "inactive"); tab.setAttribute("aria-selected", "false")
                            }
                            list.addEventListener("mousedown", function (e) {
                                if (!e.target.closest("[data-ept-skip-tab]")) close()
                            }, true)
                            tab.addEventListener("click", function (e) {
                                e.preventDefault(); e.stopPropagation()
                                if (document.querySelector("[data-ept-skip-panel]")) return
                                Array.prototype.forEach.call(list.querySelectorAll("[role=tab]"), function (t) { if (t !== tab) { t.setAttribute("data-state", "inactive"); t.setAttribute("aria-selected", "false") } })
                                tab.setAttribute("data-state", "active"); tab.setAttribute("aria-selected", "true")
                                var cur = list.parentElement.querySelector("[role=tabpanel]:not([hidden])")
                                if (cur) { cur.style.display = "none"; hidden = cur }
                                list.insertAdjacentElement("afterend", skPanel())
                            })
                        } catch (e) {}
                    }
                    var skTabTimer = setInterval(skTabs, 600)

                    window.__eptDispose = function () {
                        clearInterval(msgTimer)
                        clearInterval(skTabTimer)
                        clearInterval(chapTimer)
                        clearInterval(skTickTimer)
                        document.removeEventListener("keydown", skKey, true)
                        var ob = document.getElementById("ept-skipbtn"); if (ob) ob.remove()
                        document.documentElement.removeAttribute("data-ept-own-skip")
                        document.removeEventListener("mousemove", skActivity, true)
                        document.removeEventListener("keydown", skActivity, true)
                        document.removeEventListener("touchstart", skActivity, true)
                        skStyle.remove()
                        Array.prototype.forEach.call(document.querySelectorAll("[data-ept-skip-tab],[data-ept-skip-panel]"), function (e) { e.remove() })
                        document.documentElement.removeAttribute("data-ept-skip-active")
                        var mb = document.getElementById("ept-allwatched")
                        if (mb) mb.remove()
                        document.removeEventListener("click", onClick, true)
                        closeMenu()
                        style.remove()
                        barStyle.remove()
                        window.__eptClient = null
                    }
                }

        const VERSION = "1.0.0"
        const SIDEBAR_ICON = "https://raw.githubusercontent.com/Naluks/seanime-entry-page-tools/main/icon.png"
        const ROW = "[data-anime-meta-section-buttons-row]"
        const BAR = "[data-ept-bar]"
        const BRIDGE = "[data-ept-bridge]"

        // ------------------------------------------------------------------ settings
        function load(key, fallback) {
            try {
                const v = $storage.get(key)
                return v === undefined || v === null ? fallback : JSON.parse(JSON.stringify(v))
            }
            catch (e) {
                return fallback
            }
        }
        const settings = Object.assign({ preload: false, hide: false, newest: false, nocards: false }, load("settings", {}))
        function saveSettings() {
            $storage.set("settings", settings)
        }
        // 1.3.0: this plugin's own preload started a second stream next to the player and could delay "next episode" and duplicate subtitles.
        // It is off now (Seanime has its own preload setting); it stays off unless you turn it on again.
        if (!load("preloadOffMigrated", false)) {
            settings.preload = false
            saveSettings()
            $storage.set("preloadOffMigrated", true)
        }

        // ------------------------------------------------------------------ AniList helpers
        function getToken() {
            try {
                return String($database.anilist.getToken() || "")
            }
            catch (e) {
                return ""
            }
        }

        function gql(query, variables) {
            const res = $anilist.customQuery({ query: query, variables: variables }, getToken())
            if (res && res.errors && res.errors.length) throw new Error(String(res.errors[0].message))
            return res && res.data ? res.data : res
        }

        function cleanNames(list) {
            const out = []
            ;(list || []).forEach((n) => {
                const name = n === null || n === undefined ? "" : String(n).trim()
                if (name && out.indexOf(name) < 0) out.push(name)
            })
            return out
        }

        function pad(n) {
            return n < 10 ? "0" + n : String(n)
        }

        function dateText(d) {
            return d && d.year && d.month && d.day ? d.year + "-" + pad(d.month) + "-" + pad(d.day) : ""
        }

        function toFuzzy(text) {
            const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ""))
            return m ? { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) } : { year: null, month: null, day: null }
        }

        function readRemote(mediaId) {
            const data = gql(
                "query($id:Int){Media(id:$id){mediaListEntry{id status score(format:POINT_100) progress repeat startedAt{year month day} completedAt{year month day} customLists(asArray:true)}} Viewer{mediaListOptions{animeList{customLists}}}}",
                { id: Number(mediaId) },
            )
            const entry = data.Media && data.Media.mediaListEntry
            const result = {
                ok: true, found: !!entry, entryId: 0, status: "", score: 0, progress: 0, repeat: 0, started: "", completed: "", lists: [],
                names: cleanNames((((data.Viewer || {}).mediaListOptions || {}).animeList || {}).customLists || []),
            }
            if (entry) {
                result.entryId = entry.id || 0
                result.status = entry.status || ""
                result.score = entry.score || 0
                result.progress = entry.progress || 0
                result.repeat = entry.repeat || 0
                result.started = dateText(entry.startedAt)
                result.completed = dateText(entry.completedAt)
                const cl = entry.customLists || []
                result.lists = cleanNames(Array.isArray(cl) ? cl.filter((c) => c && c.enabled).map((c) => c.name) : Object.keys(cl).filter((k) => cl[k]))
            }
            return result
        }

        const SAVE_MUTATION = "mutation($mediaId:Int,$status:MediaListStatus,$scoreRaw:Int,$progress:Int,$repeat:Int,$startedAt:FuzzyDateInput,$completedAt:FuzzyDateInput,$customLists:[String]){SaveMediaListEntry(mediaId:$mediaId,status:$status,scoreRaw:$scoreRaw,progress:$progress,repeat:$repeat,startedAt:$startedAt,completedAt:$completedAt,customLists:$customLists){id}}"

        function save(id, p) {
            const status = String(p.status || "PLANNING")
            const score = Math.max(0, Math.min(100, Math.round(Number(p.score) || 0)))
            const progress = Math.max(0, parseInt(p.progress, 10) || 0)
            if (p.loaded && getToken()) {
                const variables = {
                    mediaId: id, status: status, scoreRaw: score, progress: progress,
                    repeat: Math.max(0, parseInt(p.repeat, 10) || 0),
                    startedAt: toFuzzy(p.started), completedAt: toFuzzy(p.completed),
                }
                if (p.hasLists) variables.customLists = cleanNames(p.lists)
                gql(SAVE_MUTATION, variables)
            }
            else {
                $anilist.updateEntry(id, status, score, progress, undefined, undefined)
            }
            refreshSoon(ctx)
        }

        // ------------------------------------------------------------------ what the page needs to know
        const mediaMemo = {} // id -> { at, media }
        function mediaFor(id, entry) {
            if (entry && entry.media) return entry.media
            const hit = mediaMemo[id]
            if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.media
            let media = null
            try {
                media = $anilist.getAnime(id)
            }
            catch (e) {
                media = null
            }
            mediaMemo[id] = { at: Date.now(), media: media }
            return media
        }

        function info(id) {
            const entry = collectionEntry(id)
            let media = mediaFor(id, entry)
            // The list copy of an anime can miss the airing info: ask for the full anime (remembered for 10 minutes)
            // (the status comes from the app as a special string object, so it is turned into plain text before comparing)
            if (media && !media.nextAiringEpisode && String(media.status) !== "FINISHED" && String(media.status) !== "CANCELLED") {
                const hit = mediaMemo["full." + id]
                if (hit && Date.now() - hit.at < 10 * 60 * 1000) media = hit.media || media
                else {
                    let full = null
                    try { full = $anilist.getAnime(id) } catch (e) { full = null }
                    mediaMemo["full." + id] = { at: Date.now(), media: full }
                    if (full) media = full
                }
            }
            const status = entry && entry.status ? String(entry.status) : "NONE"
            const progress = entry ? Number(entry.progress) || 0 : 0
            const total = media && media.episodes ? Number(media.episodes) : 0
            let aired = total || 9999
            const mstatus = media && media.status ? String(media.status) : ""
            if (media) {
                if (mstatus === "NOT_YET_RELEASED") aired = 0
                else if (mstatus === "RELEASING" && media.nextAiringEpisode && media.nextAiringEpisode.episode) aired = media.nextAiringEpisode.episode - 1
            }
            const next = status === "COMPLETED" ? 1 : progress + 1
            const title = media && media.title ? String(media.title.romaji || media.title.userPreferred || media.title.english || "") : ""
            return {
                id: id, status: status, progress: progress, score: entry ? Number(entry.score) || 0 : 0,
                repeat: entry ? Number(entry.repeat) || 0 : 0, total: total, aired: aired, next: next, title: title,
                airingAt: media && (mstatus === "RELEASING" || mstatus === "NOT_YET_RELEASED") && media.nextAiringEpisode ? Number(media.nextAiringEpisode.airingAt) || 0 : 0,
                airingEp: media && media.nextAiringEpisode ? Number(media.nextAiringEpisode.episode) || 0 : 0,
            }
        }

        function esc(text) {
            return String(text === undefined || text === null ? "" : text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
        }

        const ICON = {
            play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
            plus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
            edit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
            hide: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>',
            cards: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="10" rx="2"/><path d="M3 18h18M3 21h12"/></svg>',
            sort: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h13M3 12h9M3 18h5M17 8v12m0 0-3-3m3 3 3-3"/></svg>',
        }

        function label(i) {
            if (i.next > i.aired) return "Up to date"
            if (i.status === "COMPLETED") return "Rewatch"
            if (i.status === "REPEATING") return "Continue rewatch · Ep " + i.next
            if (i.progress > 0) return "Continue · Ep " + i.next
            return "Watch · Ep 1"
        }

        // How many episodes count as watched (all of them for a completed anime)
        function watchedCount(i) {
            if (i.status === "NONE" || i.status === "PLANNING") return 0
            if (i.status === "COMPLETED") return Math.max(i.progress, i.total, i.aired < 9999 ? i.aired : 0)
            return i.progress
        }

        function barCss(i) {
            const base = "[data-media-id=\"" + i.id + "\"][data-progress-number=\""
            const cards = (n) => "[data-episode-card]" + base + n + "\"],[data-episode-grid-item]" + base + n + "\"]"
            const rules = []
            const watchedUpTo = watchedCount(i)
            if (settings.hide && watchedUpTo > 0) {
                const sel = []
                for (let n = 1; n <= watchedUpTo; n++) sel.push(cards(n))
                rules.push(sel.join(",") + "{display:none!important}")
            }
            if (settings.nocards) rules.push("[data-episode-carousel],.UI-Carousel__root:has([data-episode-card]){display:none!important}")
            if (settings.newest) {
                const top = Math.max(i.total, i.aired < 9999 ? i.aired : 0, i.progress + 1, 1)
                for (let n = 1; n <= top; n++) rules.push(cards(n) + "{order:" + (-n) + "}")
            }
            // "Repeating" is shown as "Rewatching" without touching Seanime's own markup
            if (i.status === "REPEATING") {
                rules.push("[data-media-page-header-entry-details-status]{font-size:0}"
                    + "[data-media-page-header-entry-details-status]::before{content:\"Rewatching\";font-size:1rem;margin-right:.5rem}"
                    + "[data-media-page-header-entry-details-status]>*{font-size:.875rem}")
            }
            return rules.length ? "<style>" + rules.join("\n") + "</style>" : ""
        }

        function barHtml(i) {
            const upToDate = i.next > i.aired
            const on = (flag) => (flag ? " ept-on" : "")
            const listed = i.status !== "NONE"
            const w = watchedCount(i)
            const allWatched = settings.hide && w > 0 && i.aired > 0 && (i.aired < 9999 || i.total > 0) && w >= (i.aired < 9999 ? i.aired : i.total)
            const finishedShow = i.total > 0 && w >= i.total && !i.airingAt
            const unreleased = i.aired === 0
            const msg = (allWatched || unreleased) ? "<span data-ept-msg data-kind=\"" + (unreleased ? "unreleased" : finishedShow ? "finished" : "airing") + "\" data-at=\"" + i.airingAt + "\" data-ep=\"" + i.airingEp + "\" style=\"display:none\"></span>" : ""
            const editData = " data-id=\"" + i.id + "\" data-st=\"" + i.status + "\" data-pr=\"" + i.progress + "\" data-sc=\"" + i.score + "\" data-ti=\"" + esc(i.title) + "\""
            return barCss(i) + msg
                + "<div class=\"ept-btn ept-main" + (upToDate ? " ept-off" : "") + "\" data-ept-act=\"continue\" data-id=\"" + i.id + "\" data-ep=\"" + i.next + "\" title=\"" + (upToDate ? "No new episode to watch yet" : "Start the best torrent for episode " + i.next + " automatically") + "\">"
                + ICON.play + "<span>" + esc(label(i)) + "</span></div>"
                + "<div class=\"ept-btn ept-icon\" data-ept-act=\"edit\"" + editData + " title=\"" + (listed ? "Edit this anime on AniList" : "Add to my AniList") + "\">" + (listed ? ICON.edit : ICON.plus) + "</div>"
                + "<div class=\"ept-btn ept-icon" + on(settings.hide) + "\" data-ept-act=\"hide\" data-id=\"" + i.id + "\" title=\"" + "Hide the episodes I already watched" + "\">" + ICON.hide + "</div>"
                + "<div class=\"ept-btn ept-icon" + on(settings.nocards) + "\" data-ept-act=\"nocards\" data-id=\"" + i.id + "\" title=\"Hide the big episode cards at the top\">" + ICON.cards + "</div>"
                + "<div class=\"ept-btn ept-icon" + on(settings.newest) + "\" data-ept-act=\"newest\" data-id=\"" + i.id + "\" title=\"Newest episode first\">" + ICON.sort + "</div>"
        }

        // ------------------------------------------------------------------ the page
        const page = ctx.state({ pathname: "/", id: 0 })
        function currentId() {
            const p = page.get()
            return p.pathname === "/entry" ? p.id : 0
        }

        let lastSig = ""
        let rendering = false
        let renderStarted = 0
        let renderAgain = false

        async function renderBar(force) {
            const id = currentId()
            if (!id) return
            // A lost page request must never block later updates
            if (rendering && Date.now() - renderStarted > 5000) rendering = false
            if (rendering) {
                renderAgain = true
                return
            }
            rendering = true
            renderStarted = Date.now()
            try {
                const row = await within(ctx.dom.queryOne(ROW), 3000)
                if (!row || row === TIMEOUT) return
                const i = info(id)
                const sig = JSON.stringify([i, settings.hide, settings.newest, settings.nocards])
                let bar = await within(ctx.dom.queryOne(BAR), 3000)
                if (bar === TIMEOUT) return
                if (bar && !force && sig === lastSig) return
                lastSig = sig
                if (!bar) {
                    bar = await ctx.dom.createElement("div")
                    bar.setAttribute("data-ept-bar", "")
                    bar.setCssText("display:contents")
                    row.append(bar)
                }
                bar.setInnerHTML(barHtml(i))
            }
            catch (e) {
                console.warn("entry-page-tools: could not draw the buttons", e)
            }
            finally {
                rendering = false
                if (renderAgain) {
                    renderAgain = false
                    ctx.setTimeout(() => renderBar(false), 150)
                }
            }
        }

        let timer = null
        function scheduleBar(delay, force) {
            if (timer) return
            timer = ctx.setTimeout(() => {
                timer = null
                renderBar(!!force)
            }, delay)
        }

        // ------------------------------------------------------------------ watching
        const playing = {} // mediaId -> episode being watched
        const preloaded = {}

        function apiBase(done) {
            ctx.dom.queryOne("html").then((html) => (html ? html.getProperty("baseURI") : ""), () => "").then((uri) => {
                const m = /^https?:\/\/([^\/:]+)(?::(\d+))?/.exec(String(uri || ""))
                done("http://127.0.0.1:" + (m && m[2] ? m[2] : "43211"))
            }, () => done("http://127.0.0.1:43211"))
        }

        // Seanime can preload the next episode itself. Only preload from here when that setting is off.
        function nativePreloadOn(done) {
            apiBase((base) => {
                try {
                    ctx.fetch(base + "/api/v1/torrentstream/settings").then((res) => res.json()).then((json) => {
                        const data = json && json.data ? json.data : json
                        done(!!(data && data.preloadNextStream))
                    }, () => done(false))
                }
                catch (e) {
                    done(false)
                }
            })
        }

        function maybePreload(mediaId, episode, total) {
            if (!settings.preload) return
            const key = mediaId + ":" + episode
            if (preloaded[key]) return
            preloaded[key] = true
            const next = episode + 1
            if (total > 0 && next > total) return
            try {
                if (!ctx.torrentstream || !ctx.torrentstream.isEnabled()) return
            }
            catch (e) {
                return
            }
            nativePreloadOn((native) => {
                if (native) return
                ctx.torrentstream.preloadStream({ mediaId: mediaId, episodeNumber: next, aniDbEpisode: String(next), autoSelect: true, playbackType: "default" })
                    .then(() => console.log("entry-page-tools: preloaded episode " + next), (e) => console.warn("entry-page-tools: could not preload", e))
            })
        }

        // A rewatch starts when you finish episode 1 of an anime that is Completed
        function onEpisodeDone(mediaId, episode, total) {
            const entry = collectionEntry(mediaId)
            if (!entry || String(entry.status) !== "COMPLETED" || episode !== 1) return
            if (!takeLock("start." + mediaId, 2 * 60 * 1000)) return
            const media = entry.media || {}
            const episodes = total || Number(media.episodes) || 0
            try {
                if (episodes === 1) {
                    $anilist.updateEntryRepeat(mediaId, (Number(entry.repeat) || 0) + 1)
                    ctx.toast.info("Rewatch counted on AniList")
                }
                else {
                    $anilist.updateEntry(mediaId, "REPEATING", Number(entry.score) || 0, 1, undefined, undefined)
                    ctx.toast.info("Rewatch started on AniList")
                }
                refreshSoon(ctx)
                ctx.setTimeout(() => scheduleBar(0, true), 2500)
            }
            catch (e) {
                console.error("entry-page-tools: could not start the rewatch", e)
            }
        }

        ctx.playback.registerEventListener((ev) => {
            try {
                const st = ev && ev.state
                if (!st || !st.mediaId) return
                if (ev.isVideoCompleted || ev.isStreamCompleted) {
                    onEpisodeDone(st.mediaId, Number(st.episodeNumber), Number(st.mediaTotalEpisodes) || 0)
                    return
                }
                const pct = ev.status ? Number(ev.status.completionPercentage) : 0
                if (pct >= 0.5 && st.episodeNumber) maybePreload(st.mediaId, Number(st.episodeNumber), Number(st.mediaTotalEpisodes) || 0)
            }
            catch (e) {
                console.error("entry-page-tools: playback event failed", e)
            }
        })

        // Seanime's playback events are not sent for every way of watching (native player, streams ...).
        // Watch history is, so it is also used to notice that you finished an episode (same as Check Watched Episodes).
        function toMillis(time) {
            if (typeof time === "number") return time < 1e12 ? time * 1000 : time
            const parsed = Date.parse(String(time))
            return isNaN(parsed) ? 0 : parsed
        }
        const historySeen = {}
        let historyReady = false
        function pollHistory() {
            let history
            try {
                history = ctx.continuity.getWatchHistory() || {}
            }
            catch (e) {
                return
            }
            Object.keys(history).forEach((key) => {
                const item = history[key]
                if (!item || !item.mediaId || !item.episodeNumber || !(item.duration > 0)) return
                const updated = toMillis(item.timeUpdated)
                if (updated <= (historySeen[item.mediaId] || 0)) return
                if (!historyReady) {
                    historySeen[item.mediaId] = updated
                    return
                }
                if (item.currentTime / item.duration >= 0.85) {
                    historySeen[item.mediaId] = updated
                    onEpisodeDone(Number(item.mediaId), Number(item.episodeNumber), 0)
                }
            })
            historyReady = true
        }
        ctx.setInterval(() => pollHistory(), 5000)
        pollHistory()

        // Keep the bar and the hidden episodes in step with AniList while the page is open
        ctx.setInterval(() => {
            if (page.get().pathname === "/entry") scheduleBar(0, false)
        }, 4000)

        async function startEpisode(mediaId, episode) {
            const i = info(mediaId)
            if (episode > i.aired) {
                ctx.toast.info("Episode " + episode + " is not out yet")
                return { ok: false }
            }
            // 1. a file in your library
            try {
                const entry = await ctx.anime.getAnimeEntry(mediaId)
                const eps = (entry && entry.episodes) || []
                for (let k = 0; k < eps.length; k++) {
                    const ep = eps[k]
                    if (ep && ep.episodeNumber === episode && ep.type === "main" && ep.localFile && ep.localFile.path) {
                        await ctx.playback.playUsingMediaPlayer(String(ep.localFile.path))
                        ctx.toast.success("Playing episode " + episode)
                        return { ok: true }
                    }
                }
            }
            catch (e) {
                console.warn("entry-page-tools: no local file", e)
            }
            // 2. torrent streaming with auto-select
            try {
                if (ctx.torrentstream && ctx.torrentstream.isEnabled()) {
                    ctx.toast.info("Finding the best torrent for episode " + episode + "...")
                    await ctx.torrentstream.startStream({ mediaId: mediaId, episodeNumber: episode, aniDbEpisode: String(episode), autoSelect: true, playbackType: "default" })
                    return { ok: true }
                }
            }
            catch (e) {
                ctx.toast.error("Could not start the stream: " + String(e && e.message ? e.message : e))
                return { ok: false }
            }
            // 3. debrid streaming with auto-select
            try {
                if (ctx.debrid && ctx.debrid.hasProvider()) {
                    ctx.toast.info("Finding the best torrent for episode " + episode + "...")
                    await ctx.debridstream.startStream({ mediaId: mediaId, episodeNumber: episode, aniDBEpisode: String(episode), autoSelect: true, playbackType: "default" })
                    return { ok: true }
                }
            }
            catch (e) {
                ctx.toast.error("Could not start the stream: " + String(e && e.message ? e.message : e))
                return { ok: false }
            }
            ctx.toast.error("No local file and no streaming service is set up for this anime")
            return { ok: false }
        }

        // ------------------------------------------------------------------ messages from the page
        let handledSeq = ""

        async function handle(el) {
            const read = async (name, fallback) => {
                try {
                    const value = await el.getDataAttribute(name)
                    return value === undefined || value === null || value === "" ? fallback : String(value)
                }
                catch (e) {
                    return fallback
                }
            }
            const seq = await read("seq", "")
            if (!seq || seq === handledSeq) return
            handledSeq = seq
            const act = await read("act", "")
            const id = Number(await read("mid", "0"))
            const rid = await read("rid", "")
            let payload = {}
            try {
                payload = JSON.parse(await read("payload", "{}"))
            }
            catch (e) {
                payload = {}
            }
            if (!id || !rid) return

            let res = { ok: false, error: "Unknown request" }
            try {
                if (act === "load") {
                    res = getToken() ? readRemote(id) : { ok: false, error: "No AniList token" }
                }
                else if (act === "save") {
                    save(id, payload)
                    ctx.toast.success("AniList updated")
                    res = { ok: true }
                    ctx.setTimeout(() => scheduleBar(0, true), 1800)
                }
                else if (act === "delete") {
                    const entryId = Number(payload.entryId) || 0
                    if (!entryId) throw new Error("The entry was not found")
                    gql("mutation($id:Int){DeleteMediaListEntry(id:$id){deleted}}", { id: entryId })
                    ctx.toast.success("Removed from your list")
                    refreshSoon(ctx)
                    res = { ok: true }
                    ctx.setTimeout(() => scheduleBar(0, true), 1800)
                }
                else if (act === "continue") {
                    res = await startEpisode(id, Math.max(1, Number(payload.ep) || 1))
                }
                else if (act === "toggle") {
                    if (payload.key === "hide") settings.hide = !settings.hide
                    if (payload.key === "newest") settings.newest = !settings.newest
                    if (payload.key === "nocards") settings.nocards = !settings.nocards
                    saveSettings()
                    scheduleBar(0, true)
                    res = { ok: true }
                }
            }
            catch (e) {
                res = { ok: false, error: String(e && e.message ? e.message : e) }
                if (act !== "load") ctx.toast.error("AniList: " + res.error)
            }
            el.setAttribute("data-res", JSON.stringify(res))
            el.setAttribute("data-rrid", rid)
        }

        // ------------------------------------------------------------------ set up
        let setupRunning = false
        let setupStarted = 0

        // A page request can wait forever when the page is busy or reloading: never wait more than a few seconds for one
        const TIMEOUT = { timeout: true }
        function within(promise, ms) {
            return new Promise((resolve) => {
                let done = false
                const t = ctx.setTimeout(() => { if (!done) { done = true; resolve(TIMEOUT) } }, ms)
                Promise.resolve(promise).then((v) => { if (!done) { done = true; resolve(v) } }, () => { if (!done) { done = true; resolve(null) } })
            })
        }

        async function setup() {
            if (setupRunning && Date.now() - setupStarted > 10000) setupRunning = false
            if (setupRunning) return
            setupRunning = true
            setupStarted = Date.now()
            try {
                const have = await within(ctx.dom.queryOne(BRIDGE), 4000)
                if (have) return // it is there, or the page is too busy to answer right now: try again later
                const bridge = await ctx.dom.createElement("div")
                bridge.setAttribute("data-ept-bridge", "")
                bridge.setCssText("display:none")
                ctx.dom.asElement(bridge.id).addEventListener("click", async () => {
                    try {
                        const el = await ctx.dom.queryOne(BRIDGE)
                        if (el) await handle(el)
                    }
                    catch (e) {
                        console.warn("entry-page-tools: could not handle a request", e)
                    }
                })
                const script = await ctx.dom.createElement("script")
                script.setProperty("text", "(" + String(eptClient) + ")()")
            }
            catch (e) {
                console.warn("entry-page-tools: setup failed", e)
            }
            finally {
                setupRunning = false
            }
        }

        // chapters and skip times of the playing episode, for the page's own skip button and hotkey
        let skipInfo = null
        let lastSkips = ""
        async function pushSkips() {
            try {
                let json = ""
                if (skipInfo) {
                    let sd = null
                    const got = await within(ctx.videoCore.getSkipData(), 2500)
                    if (got && got !== TIMEOUT) sd = got
                    const iv = (x) => x && x.interval && x.interval.endTime > x.interval.startTime ? { s: x.interval.startTime, e: x.interval.endTime } : null
                    json = JSON.stringify({ id: skipInfo.id, chapters: skipInfo.chapters, op: iv(sd && sd.op), ed: iv(sd && sd.ed) })
                }
                if (json === lastSkips) return
                const el = await within(ctx.dom.queryOne(BRIDGE), 3000)
                if (!el || el === TIMEOUT) return
                if (json) el.setAttribute("data-skips", json)
                else el.removeAttribute("data-skips")
                lastSkips = json
            }
            catch (e) {}
        }
        ctx.videoCore.addEventListener("video-loaded", (event) => {
            const info = event && event.state && event.state.playbackInfo
            if (!info) return
            const chapters = ((info.mkvMetadata && info.mkvMetadata.chapters) || []).map((c) => ({ t: String(c.text || ""), s: Number(c.start) || 0, e: Number(c.end) || 0 }))
            skipInfo = { id: String(info.id || "") + ":" + Date.now(), chapters: chapters }
            lastSkips = ""
            pushSkips()
            ctx.setTimeout(() => pushSkips(), 2500)
        })
        ctx.setInterval(() => { if (skipInfo) pushSkips() }, 4000)

        let stops = []
        function observe() {
            stops.forEach((stop) => { try { stop() } catch (e) {} })
            stops = []
            try {
                const o = ctx.dom.observe(ROW, () => scheduleBar(120, false))
                stops.push(o[0])
            }
            catch (e) {
                console.warn("entry-page-tools: could not watch the page", e)
            }
        }

        ctx.screen.onNavigate((e) => {
            page.set({ pathname: e.pathname, id: Number(e.searchParams && e.searchParams.id) || 0 })
            if (e.pathname === "/entry") {
                lastSig = ""
                scheduleBar(300, true)
                ctx.setTimeout(() => scheduleBar(0, true), 1500)
            }
        })

        ctx.dom.onReady(async () => {
            await setup()
            observe()
            try {
                const s = ctx.screen.state().get()
                page.set({ pathname: s.pathname, id: Number(s.searchParams && s.searchParams.id) || 0 })
            }
            catch (e) {}
            scheduleBar(300, true)
        })

        // The counter can be edited by hand on the page: notice it and redraw the buttons (Continue, hidden episodes...)
        let lastInfoSig = ""
        ctx.setInterval(() => {
            try {
                const id = currentId()
                if (!id) { lastInfoSig = ""; return }
                const sg = id + ":" + JSON.stringify(info(id))
                if (sg !== lastInfoSig) {
                    const first = lastInfoSig === "" || lastInfoSig.split(":")[0] !== String(id)
                    lastInfoSig = sg
                    if (!first) scheduleBar(0, false)
                }
            }
            catch (e) {}
        }, 2000)

        // Heal by itself: if the page lost the bridge (reload, reconnect) or a request got stuck, set everything up again
        ctx.setInterval(async () => {
            try {
                if (rendering && Date.now() - renderStarted > 5000) rendering = false
                const b = await within(ctx.dom.queryOne(BRIDGE), 4000)
                if (b !== TIMEOUT && !b) {
                    await setup()
                    observe()
                    lastSig = ""
                    if (page.get().pathname === "/entry") scheduleBar(200, true)
                }
            }
            catch (e) {}
        }, 6000)

        ctx.dom.onMainTabReady(async () => {
            await setup()
            rendering = false
            lastSig = ""
            observe()
            scheduleBar(300, true)
        })

        // ------------------------------------------------------------------ tray (settings)
        const tray = ctx.newTray({ iconUrl: SIDEBAR_ICON, withContent: true, tooltipText: "Entry Page Tools" })
        const preloadRef = ctx.fieldRef(settings.preload ? "on" : "off")
        const hideRef = ctx.fieldRef(settings.hide ? "on" : "off")
        const nocardsRef = ctx.fieldRef(settings.nocards ? "on" : "off")
        const newestRef = ctx.fieldRef(settings.newest ? "on" : "off")
        const onOff = [{ label: "On", value: "on" }, { label: "Off", value: "off" }]

        function setting(key, flagName) {
            ctx.registerEventHandler(key, (event) => {
                settings[flagName] = event.value === "on"
                saveSettings()
                scheduleBar(0, true)
            })
        }
        setting("ept-preload", "preload")
        setting("ept-hide", "hide")
        setting("ept-newest", "newest")
        setting("ept-nocards", "nocards")

        tray.render(() => tray.stack([
            tray.text("Entry Page Tools", { style: { fontWeight: "700", fontSize: "1rem" } }),
            tray.text("Preload the next episode from this plugin (off by default: use Seanime's own preload setting instead, this one can clash with the native player)", { style: { fontSize: "0.8rem", opacity: "0.7" } }),
            tray.select({ fieldRef: preloadRef, options: onOff, onChange: "ept-preload" }),
            tray.text("Hide watched episodes on the anime page", { style: { fontSize: "0.8rem", opacity: "0.7" } }),
            tray.select({ fieldRef: hideRef, options: onOff, onChange: "ept-hide" }),
            tray.text("Newest episode first", { style: { fontSize: "0.8rem", opacity: "0.7" } }),
            tray.select({ fieldRef: newestRef, options: onOff, onChange: "ept-newest" }),
            tray.text("Hide the big episode cards on the anime page", { style: { fontSize: "0.8rem", opacity: "0.7" } }),
            tray.select({ fieldRef: nocardsRef, options: onOff, onChange: "ept-nocards" }),
        ], { gap: 2 }))
    })
}
