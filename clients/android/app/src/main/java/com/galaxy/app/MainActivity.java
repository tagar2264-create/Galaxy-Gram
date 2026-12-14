package com.galaxy.app;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.view.Gravity;
import android.graphics.Color;

public final class MainActivity extends Activity {
  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    String url = getString(getResources().getIdentifier("galaxy_web_url", "string", getPackageName()));
    if (url == null || url.isEmpty() || url.equals("@string/galaxy_web_url")) {
      TextView view = new TextView(this);
      view.setText("✦ Galaxy\n\nУкажи адрес опубликованной веб-версии в res/values/strings.xml.");
      view.setTextColor(Color.WHITE); view.setBackgroundColor(Color.rgb(14, 11, 22)); view.setGravity(Gravity.CENTER);
      setContentView(view); return;
    }
    WebView web = new WebView(this); web.setWebViewClient(new WebViewClient());
    web.getSettings().setJavaScriptEnabled(true); web.getSettings().setDomStorageEnabled(true);
    web.loadUrl(url); setContentView(web);
  }
}
