package com.galaxy.app;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.FrameLayout;
import android.widget.Toast;

public final class MainActivity extends Activity {
  private static final int BG = Color.rgb(13, 11, 20);
  private static final int PANEL = Color.rgb(22, 18, 31);
  private static final int PURPLE = Color.rgb(165, 129, 255);
  private WebView web;
  private TextView[] tabs;
  private int selectedTab = 0;

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    Window window = getWindow();
    window.setStatusBarColor(BG);
    window.setNavigationBarColor(BG);
    window.getDecorView().setSystemUiVisibility(0);

    String url = getString(R.string.galaxy_web_url).trim();
    if (url.isEmpty()) { showSetupScreen(); return; }

    LinearLayout shell = new LinearLayout(this);
    shell.setOrientation(LinearLayout.VERTICAL);
    shell.setBackgroundColor(BG);
    FrameLayout webHost = new FrameLayout(this);
    shell.addView(webHost, new LinearLayout.LayoutParams(-1, 0, 1));

    web = new WebView(this);
    web.setBackgroundColor(BG);
    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setDatabaseEnabled(true);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(true);
    settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    settings.setJavaScriptCanOpenWindowsAutomatically(false);
    settings.setSupportMultipleWindows(false);
    web.setWebViewClient(new WebViewClient());
    web.setWebChromeClient(new WebChromeClient());
    webHost.addView(web, new FrameLayout.LayoutParams(-1, -1));

    shell.addView(buildBottomBar(), new LinearLayout.LayoutParams(-1, dp(68)));
    setContentView(shell);
    web.loadUrl(url);
  }

  private View buildBottomBar() {
    LinearLayout bar = new LinearLayout(this);
    bar.setGravity(Gravity.CENTER);
    bar.setOrientation(LinearLayout.HORIZONTAL);
    bar.setPadding(dp(7), dp(6), dp(7), dp(7));
    bar.setBackground(background(PANEL, dp(18), 0x443A304C));
    String[] labels = {"Чаты", "Группы", "Избранное", "Профиль"};
    String[] glyphs = {"▤", "♧", "☆", "●"};
    tabs = new TextView[labels.length];
    for (int i = 0; i < labels.length; i++) {
      final int index = i;
      LinearLayout item = new LinearLayout(this);
      item.setOrientation(LinearLayout.VERTICAL);
      item.setGravity(Gravity.CENTER);
      item.setPadding(2, 2, 2, 2);
      TextView icon = new TextView(this);
      icon.setText(glyphs[i]); icon.setTextSize(19); icon.setGravity(Gravity.CENTER);
      TextView title = new TextView(this);
      title.setText(labels[i]); title.setTextSize(10); title.setGravity(Gravity.CENTER);
      title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
      item.addView(icon); item.addView(title);
      tabs[i] = title;
      item.setOnClickListener(v -> navigate(index));
      bar.addView(item, new LinearLayout.LayoutParams(0, -1, 1));
    }
    updateTabs();
    return bar;
  }

  private void navigate(int index) {
    selectedTab = index; updateTabs();
    if (web == null) return;
    String js;
    switch (index) {
      case 1: js = "document.querySelector('[data-tab=groups]')?.click()"; break;
      case 2: js = "document.querySelector('[data-tab=saved]')?.click()"; break;
      case 3: js = "document.querySelector('.profile-row')?.click()"; break;
      default: js = "document.querySelector('.sidebar')?.classList.remove('open'); document.querySelector('#messages')?.scrollIntoView({block:'end'})";
    }
    web.evaluateJavascript(js, null);
  }

  private void updateTabs() {
    if (tabs == null) return;
    for (int i = 0; i < tabs.length; i++) tabs[i].setTextColor(i == selectedTab ? PURPLE : Color.rgb(143, 134, 158));
  }

  private void showSetupScreen() {
    LinearLayout page = new LinearLayout(this);
    page.setOrientation(LinearLayout.VERTICAL); page.setGravity(Gravity.CENTER); page.setPadding(dp(28), dp(28), dp(28), dp(28));
    page.setBackgroundColor(BG);
    TextView logo = new TextView(this); logo.setText("✦"); logo.setTextSize(42); logo.setTextColor(PURPLE); logo.setGravity(Gravity.CENTER);
    TextView title = new TextView(this); title.setText("Galaxy"); title.setTextSize(30); title.setTypeface(Typeface.DEFAULT, Typeface.BOLD); title.setTextColor(Color.WHITE); title.setGravity(Gravity.CENTER);
    TextView note = new TextView(this); note.setText("Мобильное приложение готово к подключению.\n\nУкажи адрес опубликованного Galaxy в clients/android/app/src/main/res/values/strings.xml — в поле galaxy_web_url."); note.setTextSize(14); note.setTextColor(Color.rgb(178, 169, 194)); note.setGravity(Gravity.CENTER); note.setLineSpacing(dp(5), 1f);
    page.addView(logo); page.addView(title); page.addView(note);
    setContentView(page);
  }

  private GradientDrawable background(int color, int radius, int stroke) {
    GradientDrawable d = new GradientDrawable(); d.setColor(color); d.setCornerRadius(radius); d.setStroke(dp(1), stroke); return d;
  }
  private int dp(int value) { return (int)(value * getResources().getDisplayMetrics().density + 0.5f); }

  @Override public void onBackPressed() {
    if (web != null) {
      web.evaluateJavascript("(function(){const s=document.querySelector('.sidebar'); if(s?.classList.contains('open')){s.classList.remove('open');return 'handled'} const m=document.querySelector('.galaxy-modal-layer'); if(m){m.querySelector('[data-close]')?.click();return 'handled'} return 'no'})()", result -> {
        if ("\"no\"".equals(result)) { if (web.canGoBack()) web.goBack(); else superOnBack(); }
      });
    } else super.onBackPressed();
  }
  private void superOnBack() { super.onBackPressed(); }
}
