<!-- Floating controls in the corner: theme (while editing) and the mode switch. Hidden when printing. -->
<script lang="ts">
  import { THEMES, type ThemeId } from '../model/menu';
  import { THEME_INFO } from '../themes';

  let {
    editing,
    theme,
    onthemechange,
    ontoggle,
  }: {
    editing: boolean;
    theme: ThemeId;
    onthemechange: (theme: ThemeId) => void;
    ontoggle: () => void;
  } = $props();

  const uid = $props.id();
</script>

<!-- A labelled landmark, so screen-reader users can jump straight to it. -->
<aside class="toolbar" aria-label="Menu tools">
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
  <button type="button" class="toolbar__button toolbar__button--primary" onclick={ontoggle}>
    {editing ? 'Done' : 'Edit'}
  </button>
</aside>
