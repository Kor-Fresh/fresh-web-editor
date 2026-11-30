export interface EditorOptions {
	value?: string;
	draftKey?: string;
	label?: string;
	onChange?: (html: string) => void;
}
export declare function mountEditor(
	container: HTMLElement,
	options?: EditorOptions,
): {
	getHTML(): string;
	setHTML(html: string): void;
	destroy(): void;
};
