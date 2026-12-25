import { useEffect, useState } from "react";
import { Modal, Pager, date, request, type Page } from "./whisper";
type Dashboard = Page & {
  total: number;
  pending: number;
  csrf: string;
  remaining: number;
};
export default function Admin({ close }: { close: () => void }) {
  const [data, set] = useState<Dashboard>(),
    [filter, select] = useState("all"),
    [busy, wait] = useState(true),
    [error, report] = useState(""),
    [remove, confirm] = useState("");
  async function run(
    action: string,
    n = 1,
    view = filter,
    id = "",
    password = "",
  ) {
    wait(true);
    report("");
    confirm("");
    try {
      if (action === "login") await request({ action, password });
      else if (action === "logout") {
        await request({ action }, data?.csrf);
        set(undefined);
        return;
      } else if (id) {
        await request(
          { action, id, confirm: action === "delete" ? id : undefined },
          data?.csrf,
        );
        window.dispatchEvent(new Event("tree-refresh"));
      }
      const result = await request<Dashboard>({
        action: "admin",
        filter: view,
        page: n,
      });
      select(view);
      set(result);
    } catch (code) {
      if (code === 401) {
        set(undefined);
        report(
          action === "login"
            ? "Incorrect password."
            : action === "init"
              ? ""
              : "Please sign in again.",
        );
      } else
        report(
          code === 429
            ? "Too many attempts. Try again later."
            : code === 507
              ? "The pending queue is full."
              : "Request failed. Please retry.",
        );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void run("init");
  }, []);
  useEffect(() => {
    if (!data) return;
    const timer = setTimeout(() => {
      set(undefined);
      report("Please sign in again.");
    }, data.remaining * 1000);
    return () => clearTimeout(timer);
  }, [data]);
  return (
    <Modal title="Whisper Tree · Admin" close={close}>
      {error && <p role="alert">{error}</p>}
      {!data ? (
        busy ? (
          <p role="status">Connecting…</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(
                "login",
                1,
                "all",
                "",
                String(new FormData(e.currentTarget).get("password")),
              );
            }}
          >
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                maxLength={128}
              />
            </label>
            <button>Sign in</button>
          </form>
        )
      ) : (
        <fieldset disabled={busy}>
          <div className="treeBar">
            {data.total} total · {data.pending} pending
            <button onClick={() => run("logout")}>Log out</button>
          </div>
          <div className="filters">
            {["all", "pending", "approved", "hidden"].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => run("list", 1, f)}
              >
                {f}
              </button>
            ))}
          </div>
          {!data.messages.length && <p>No messages here.</p>}
          {data.messages.map((note) => {
            const act = (action: string) =>
              run(action, data.page, filter, note.id);
            return (
              <div className="review" key={note.id}>
                <strong dir="auto">{note.name}</strong> · {date(note)} ·{" "}
                {note.status}
                <p dir="auto">{note.message}</p>
                {remove === note.id ? (
                  <>
                    <span>Delete permanently?</span>{" "}
                    <button onClick={() => act("delete")}>
                      Confirm delete
                    </button>
                    <button onClick={() => confirm("")}>Cancel</button>
                  </>
                ) : (
                  <>
                    {note.status !== "approved" && (
                      <button onClick={() => act("approved")}>Approve</button>
                    )}
                    {note.status === "hidden" ? (
                      <button onClick={() => act("pending")}>
                        Restore to pending
                      </button>
                    ) : (
                      <button onClick={() => act("hidden")}>Hide</button>
                    )}
                    <button onClick={() => confirm(note.id)}>Delete</button>
                  </>
                )}
              </div>
            );
          })}
          <Pager data={data} busy={busy} load={(n) => run("list", n)} />
        </fieldset>
      )}
    </Modal>
  );
}
