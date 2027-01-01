import { setIcon } from "obsidian";
import { t } from "../i18n";
import { inputUsage } from "../utils/TokenCounter";

export class ChatInput {
	private containerEl: HTMLElement;
	private textareaEl: HTMLTextAreaElement;
	private usageEl: HTMLElement;
	private meterEl: HTMLMeterElement;
	private countEl: HTMLElement;
	private contextTokens = 0;
	private contextWindow?: number;
	private sendBtn: HTMLButtonElement;
	private onSend: (text: string) => void;
	private isComposing = false;

	constructor(containerEl: HTMLElement, onSend: (text: string) => void) {
		this.containerEl = containerEl;
		this.onSend = onSend;
		this.build();
	}

	private build(): void {
		const wrapper = this.containerEl.createDiv({ cls: "llm-chat-input" });

		// テキストエリア（auto-expanding）
		this.textareaEl = wrapper.createEl("textarea", {
			cls: "llm-input-textarea",
			attr: {
				placeholder: t("input.placeholder"),
				rows: "1",
			},
		});

		// Sendボタン（テキストエリアと同じ行）
		this.sendBtn = wrapper.createEl("button", {
			cls: "llm-send-btn clickable-icon",
			attr: { "aria-label": t("input.send") },
		});
		setIcon(this.sendBtn, "send");
		this.sendBtn.addEventListener("click", () => {
			this.send();
		});

		this.usageEl = this.containerEl.createDiv({ cls: "llm-input-usage", title: t("input.estimateScope") });
		this.meterEl = this.usageEl.createEl("meter", { attr: { "aria-label": t("input.estimateScope") } });
		this.countEl = this.usageEl.createSpan();

		// auto-expand + Sendボタン状態更新
		this.textareaEl.addEventListener("input", () => {
			this.autoExpand();
			this.updateSendBtnState();
		});

		// 初期状態（空）
		this.sendBtn.addClass("is-empty");

		// IME
		this.textareaEl.addEventListener("compositionstart", () => {
			this.isComposing = true;
		});
		this.textareaEl.addEventListener("compositionend", () => {
			this.isComposing = false;
		});

		// Enter送信
		this.textareaEl.addEventListener("keydown", (e: KeyboardEvent) => {
			if (e.key === "Enter" && !e.shiftKey && !this.isComposing && !e.isComposing) {
				e.preventDefault();
				this.send();
			}
		});
	}

	private autoExpand(): void {
		const textarea = this.textareaEl;
		textarea.setCssStyles({ height: "auto" });
		const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
		const maxHeight = viewportHeight * 0.25;
		const scrollHeight = textarea.scrollHeight;
		textarea.setCssStyles({
			height: `${Math.min(scrollHeight, maxHeight)}px`,
			overflowY: scrollHeight > maxHeight ? "auto" : "hidden",
		});
	}

	setTokenContext(tokens: number, windowSize?: number): void {
		this.contextTokens = tokens;
		this.contextWindow = windowSize;
		this.updateUsage();
	}

	private updateUsage(): void {
		const { used, limit, level } = inputUsage(this.textareaEl.value, this.contextTokens, this.contextWindow);
		this.meterEl.hidden = !limit;
		if (limit) {
			this.meterEl.max = limit;
			this.meterEl.high = limit * 0.8;
			this.meterEl.optimum = 0;
			this.meterEl.value = Math.min(used, limit);
		}
		const label = limit
			? t("input.estimate", { used: used.toLocaleString(), limit: limit.toLocaleString() })
			: t("input.estimateUnknown", { used: used.toLocaleString() });
		const warning = level === "over" ? t("input.over") : level === "warning" ? t("input.near") : "";
		this.countEl.setText(warning + label);
		this.usageEl.toggleClass("is-warning", level === "warning");
		this.usageEl.toggleClass("is-over", level === "over");
	}

	private updateSendBtnState(): void {
		this.updateUsage();
		this.sendBtn.toggleClass("is-empty", !this.textareaEl.value.trim());
	}

	private send(): void {
		const text = this.textareaEl.value.trim();
		if (!text) return;
		this.onSend(text);
		this.textareaEl.value = "";
		this.textareaEl.setCssStyles({ height: "auto" });
		this.textareaEl.focus();
		this.updateSendBtnState();
	}

	triggerSend(): void {
		this.send();
	}

	setValue(text: string): void {
		this.textareaEl.value = text;
		this.autoExpand();
		this.updateSendBtnState();
	}

	focus(): void {
		this.textareaEl.focus();
	}

	disable(): void {
		this.textareaEl.disabled = true;
	}

	enable(): void {
		this.textareaEl.disabled = false;
	}

	disableSend(): void {
		this.sendBtn.disabled = true;
	}

	enableSend(): void {
		this.sendBtn.disabled = false;
	}

	destroy(): void {
		// キーボード対応は responsive.ts の setupMobileViewportHandler に委譲
	}
}
