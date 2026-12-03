<!-- Floating controls in the corner: theme (while editing), copy the link, switch modes. Hidden when printing. -->
<script lang="ts">
  import { THEMES, type ThemeId } from '../model/menu';
  import { THEME_INFO } from '../themes';

  let {
    editing,
    theme,
    onthemechange,
    ontoggle,
    oncopy,
  }: {
    editing: boolean;
    theme: ThemeId;
    onthemechange: (theme: ThemeId) => void;
    ontoggle: () => void;
    oncopy: () => Promise<boolean>;
  } = $props();

  const uid = $props.id();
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
  {#if editing}
    <label class="toolbar__theme">
      <span class="toolbar__theme-label" id="{uid}-theme">Theme</span>
      <select
        class="toolbar__select"
        aria-labelledby="{uid}-theme"
        value={theme}
        onchange={(e) => onthemechange(e.currentTarget.value as ThemeId)}
      >
        {#each THEMES as id (id)}
          <option value={id}>{THEME_INFO[id].label}</option>
        {/each}
      </select>
    </label>
  {/if}
  <button type="button" class="toolbar__button" onclick={copy}>Copy link</button>
  <button type="button" class="toolbar__button toolbar__button--primary" onclick={ontoggle}>
    {editing ? 'Done' : 'Edit'}
  </button>
</div>
