import { page, userEvent } from "vite-plus/test/browser";
import { expect, it, vi } from "vite-plus/test";

import "~/index.css";

import { render } from "../../../test/render";
import { Sidebar, SidebarProvider, SidebarTrigger } from "./sidebar";

it("restores collapsed and expanded desktop state after remounting", async () => {
  await page.viewport(1280, 800);
  const storageKey = "sidebar_persistence_test";
  localStorage.removeItem(storageKey);
  const layout = () => (
    <SidebarProvider storageKey={storageKey}>
      <SidebarTrigger />
    </SidebarProvider>
  );
  {
    await using screen = await render(layout(), { router: false /* no routes involved */ });
    const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });
    await expect.element(trigger).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(trigger);
    await expect.element(trigger).toHaveAttribute("aria-pressed", "false");
  }
  {
    await using screen = await render(layout(), { router: false /* no routes involved */ });
    const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });
    await expect.element(trigger).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(trigger);
  }
  await using screen = await render(layout(), { router: false /* no routes involved */ });
  await expect
    .element(screen.getByRole("button", { name: "Toggle Sidebar" }))
    .toHaveAttribute("aria-pressed", "true");
  localStorage.removeItem(storageKey);
});

it("reveals a collapsed sidebar on hover without changing its saved state or layout", async () => {
  await page.viewport(1280, 800);
  const storageKey = "sidebar_hover_test";
  localStorage.setItem(storageKey, "false");
  const selectChat = vi.fn();
  await using screen = await render(
    <SidebarProvider storageKey={storageKey}>
      <Sidebar hoverReveal>
        <SidebarTrigger aria-label="Pin Sidebar" />
        <button type="button" onClick={selectChat}>
          Chat
        </button>
      </Sidebar>
      <SidebarTrigger />
      <button type="button" style={{ marginLeft: 400 }}>
        Conversation
      </button>
    </SidebarProvider>,
    { router: false /* no routes involved */ },
  );
  const panel = screen.container.querySelector<HTMLElement>('[data-slot="sidebar-container"]')!;
  const gap = screen.container.querySelector<HTMLElement>('[data-slot="sidebar-gap"]')!;
  const edge = screen.container.querySelector<HTMLElement>('[data-slot="sidebar-hover-edge"]')!;
  await userEvent.hover(edge);
  await vi.waitFor(() => {
    expect(panel.inert).toBe(false);
    expect(panel.getBoundingClientRect().left).toBe(0);
    expect(gap.getBoundingClientRect().width).toBe(0);
  });
  await userEvent.click(screen.getByRole("button", { name: "Chat", exact: true }));
  expect(selectChat).toHaveBeenCalledOnce();
  expect(localStorage.getItem(storageKey)).toBe("false");
  await expect
    .element(screen.getByRole("button", { name: "Toggle Sidebar" }))
    .toHaveAttribute("aria-pressed", "false");
  await userEvent.hover(screen.getByRole("button", { name: "Conversation" }));
  await vi.waitFor(() => {
    expect(panel.inert).toBe(true);
    expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(0);
  });
  await userEvent.hover(edge);
  await userEvent.click(screen.getByRole("button", { name: "Chat", exact: true }));
  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(panel.inert).toBe(true));
  await expect.element(screen.getByRole("button", { name: "Toggle Sidebar" })).toHaveFocus();

  await userEvent.hover(screen.getByRole("button", { name: "Conversation" }));
  await userEvent.hover(edge);
  await userEvent.click(screen.getByRole("button", { name: "Pin Sidebar" }));
  await userEvent.hover(screen.getByRole("button", { name: "Conversation" }));
  await vi.waitFor(() => {
    expect(panel.inert).toBe(false);
    expect(gap.getBoundingClientRect().width).toBeGreaterThan(0);
  });
  await expect
    .element(screen.getByRole("button", { name: "Toggle Sidebar" }))
    .toHaveAttribute("aria-pressed", "true");
  localStorage.removeItem(storageKey);
});
