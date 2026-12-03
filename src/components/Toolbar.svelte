<!-- Floating controls in the corner: switch modes and copy the menu's link. Hidden when printing. -->
<script lang="ts">
  let {
    editing,
    ontoggle,
    oncopy,
  }: { editing: boolean; ontoggle: () => void; oncopy: () => Promise<boolean> } = $props();

  let status = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    const ok = await oncopy();
    status = ok ? 'Link copied' : "Couldn't copy the link";
    clearTimeout(timer);
    timer = setTimeout(() => (status = ''), 2500);
  }
</script>

<div class="toolbar" role="toolbar" aria-label="Menu tools">
  <span class="toolbar__status" role="status">{status}</span>
  <button type="button" class="toolbar__button" onclick={copy}>Copy link</button>
  <button type="button" class="toolbar__button toolbar__button--primary" onclick={ontoggle}>
    {editing ? 'Done' : 'Edit'}
  </button>
</div>
