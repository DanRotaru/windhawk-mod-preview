<script setup lang="ts">
const year = new Date().getFullYear();
</script>

<template>
  <footer class="site-footer">
    <span>Unofficial tool, not affiliated with Windhawk. Get Windhawk at <a href="https://windhawk.net/" target="_blank" rel="noopener">windhawk.net</a>.</span>
    <span>
      &copy; {{ year }} <a href="https://dan13.me/" target="_blank" rel="noopener">Dan Rotaru</a> &middot;
      <a href="https://github.com/DanRotaru/windhawk-mod-preview" target="_blank" rel="noopener">Source on GitHub</a>
    </span>
  </footer>
</template>
