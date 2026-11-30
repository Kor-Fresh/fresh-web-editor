import { defineComponent, h, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { mountEditor } from '../core.js';

export const Editor = defineComponent({
	name: 'Editor',
	props: { modelValue: { type: String, default: '' }, draftKey: String, label: String },
	emits: ['update:modelValue'],
	setup(props, { emit }) {
		const host = ref(null);
		let editor;
		function mount() {
			editor?.destroy();
			editor = mountEditor(host.value, {
				value: props.modelValue,
				label: props.label,
				draftKey: props.draftKey,
				onChange: (html) => emit('update:modelValue', html),
			});
		}
		onMounted(mount);
		watch(() => [props.label, props.draftKey], mount, { flush: 'post' });
		watch(
			() => props.modelValue,
			(html) => editor?.setHTML(html),
		);
		onBeforeUnmount(() => editor?.destroy());
		return () => h('div', { ref: host });
	},
});
export default Editor;
