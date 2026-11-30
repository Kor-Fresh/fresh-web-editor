import type { DefineComponent } from 'vue';
export declare const Editor: DefineComponent<{
	modelValue?: string;
	draftKey?: string;
	label?: string;
	'onUpdate:modelValue'?: (value: string) => void;
}>;
export default Editor;
