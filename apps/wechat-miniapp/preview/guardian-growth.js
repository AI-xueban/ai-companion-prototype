// 家长学情内的成长报告。只使用当前组件生命周期内的演示记录。
class GuardianGrowthReport extends HTMLElement {
    connectedCallback() {
        if (this.shadowRoot) { this.mountReview(); return; }
        const host = this, root = this.attachShadow({ mode: 'open' }), viewport = this.closest('.parent-main');
        root.innerHTML = `<style>
:host{--ink:#302f2e;--muted:#77736f;--accent:#b84b36;--peach:#faeee7;--line:#e9e5df;--bg:#f7f5f1;--green:#39705c}
*{box-sizing:border-box}
:host{margin:0;font-family:"Microsoft YaHei","PingFang SC",sans-serif;background:var(--bg);color:var(--ink);font-size:16px;line-height:1.65}
button,select{font:inherit;color:inherit}
button{cursor:pointer}
button:focus-visible,select:focus-visible{outline:3px solid #39705c;outline-offset:3px}
button{border:0;background:none}
svg{width:22px;height:22px;stroke:currentColor;stroke-width:1.6;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.review{max-width:780px;margin:20px auto;padding:14px 20px;background:white;border:1px solid var(--line);border-radius:16px;font-size:13px}
.review a{color:var(--accent)}
.review select{margin-left:8px;max-width:180px}
.app{max-width:430px;margin:auto;min-height:100vh;background:var(--bg)}
.head{padding:20px 20px 12px;display:flex;align-items:center;justify-content:space-between}
.identity{display:flex;gap:11px;align-items:center}
.avatar{width:42px;height:42px;border-radius:15px;background:#eadcc8;display:grid;place-items:center;color:#6d5842;font-weight:700}
.head h1{font-size:18px;line-height:26px;margin:0}
.head .sub{font-size:12px;color:var(--muted)}
.brand{width:32px;height:32px;color:var(--accent);display:grid;place-items:center}
.toolbar{position:sticky;top:0;z-index:5;background:var(--bg);display:flex;justify-content:space-between;align-items:center;padding:0 16px 14px;gap:6px}
.tabs{display:flex;background:#ece8e1;border-radius:11px;padding:3px}
.tabs button{height:44px;padding:0 11px;white-space:nowrap;font-size:14px;border-radius:9px;color:#6c6761}
.tabs button[aria-selected=true]{background:white;color:var(--accent);font-weight:700;box-shadow:0 1px 4px #3328110c}
.date{display:flex;align-items:center;justify-content:flex-end;gap:4px;font-size:13px;min-height:44px;padding:0 2px;white-space:nowrap}
.date svg{width:16px}
.body{padding:0 16px 24px}
.hero{position:relative;border-radius:20px;background:#f3e4d7;padding:22px 20px 18px;overflow:hidden;margin-bottom:24px}
.hero.day{background:#f1e9da}
.hero.month{background:#eee7db}
.eyebrow{font-size:13px;letter-spacing:1px;color:#795641;display:flex;align-items:center;gap:7px;margin-bottom:14px}
.hero h2{font-size:25px;line-height:1.45;font-weight:700;letter-spacing:-.7px;position:relative;margin:0 0 14px;max-width:290px}
.hero p{font-size:15px;line-height:1.8;position:relative;margin:0;max-width:300px;color:#5c4d43}
.hero .hero-bottom{margin-top:18px;padding-top:14px;border-top:1px solid #cbb59d66;display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#735c47}
.hero-art{position:absolute;width:110px;height:110px;right:-20px;top:10px;opacity:.17;stroke:#9b6a41;stroke-width:.9}
.section{margin-bottom:24px}
.section-title{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px}
.section-title h2{font-size:17px;line-height:26px;margin:0}
.index{font-size:12px;color:#948a7d;letter-spacing:2px;font-weight:400}
.card{background:white;border:1px solid #eae5dd;border-radius:16px;overflow:hidden}
.card.pad{padding:18px}
.story{display:block;width:100%;text-align:left;padding:18px}
.story-head{display:flex;gap:12px;align-items:flex-start}
.iconbox{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:#f7eee4;color:#a56c30;flex-shrink:0}
.iconbox.green{color:#39705c;background:#eaf1eb}
.iconbox.blue{color:#526d86;background:#edf1f7}
.story h3,.card h3{font-size:16px;line-height:25px;margin:0 0 4px}
.small{font-size:13px;color:var(--muted);line-height:21px}
.story p,.card p{margin:12px 0 0;line-height:1.8;font-size:15px;color:#625d57}
.story-foot{display:flex;justify-content:space-between;align-items:center;color:var(--accent);font-size:13px;margin-top:14px}
.story-foot svg{width:17px}
.mini-results{display:flex;gap:8px;margin-top:15px}
.mini-results>div{background:#f7f6f3;border-radius:10px;flex:1;padding:10px 12px;font-size:12px;color:var(--muted)}
.mini-results strong{font-size:23px;color:var(--ink);display:block;line-height:1.35}
.mini-results strong span{font-size:13px;font-weight:400;margin-left:3px}
.note{background:#f4f5ed;border-left:3px solid #99a17a;padding:12px 14px;margin-top:14px;color:#596147;font-size:13px;line-height:1.75}
.action{border-radius:16px;background:#edf1e9;padding:18px}
.action .tag{color:#53705a;font-size:13px;display:flex;align-items:center;gap:8px;margin-bottom:9px}
.action blockquote{font-size:17px;font-weight:600;margin:0;line-height:1.8;color:#365541}
.action p{font-size:13px;margin:10px 0 0;color:#64715f}
.row{display:flex;align-items:center;gap:11px;padding:14px 16px;width:100%;text-align:left;min-height:64px}
.row+.row{border-top:1px solid var(--line)}
.row .grow{flex:1}
.row strong{font-size:15px;font-weight:500}
.row .num{font-size:14px;color:#6e6157}
.row>svg:last-child{width:16px;color:#9f978e}
.metrics{display:grid;grid-template-columns:1fr 1fr;gap:0;margin-top:12px}
.metric{padding:12px 16px}
.metric:nth-child(even){border-left:1px solid var(--line)}
.metric strong{font-size:25px;line-height:1.4}
.metric span{font-size:13px;color:var(--muted);display:block}
.metric em{font-size:12px;font-style:normal;color:var(--muted)}
.timeline{padding:2px 0 2px 10px;margin:16px 0 0}
.event{border-left:1px solid #d8d0c3;padding:0 0 20px 19px;position:relative}
.event:last-child{padding-bottom:0}
.event:before{content:"";position:absolute;left:-5px;top:7px;width:9px;height:9px;background:#c59568;border-radius:50%;box-shadow:0 0 0 4px white}
.event:last-child:before{background:#57846a}
.event .when{font-size:12px;color:#8c7e6d;display:block;margin-bottom:3px}
.event strong{font-size:15px}
.event p{font-size:14px;margin:3px 0 0;line-height:1.7}
.voice{position:relative;padding:18px;background:#fff;border-radius:16px;border:1px solid var(--line)}
.voice blockquote{margin:0 0 12px;font-size:17px;line-height:1.8}
.voice .signature{font-size:12px;color:#81766a;text-align:right}
.coverage{font-size:12px;color:#827b72;text-align:center;margin:22px 6px 0;line-height:1.9}
.coverage button{color:#786f65;text-decoration:underline;min-height:44px}
.alert{background:#fff2da;color:#7a531c;border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px}
.empty{text-align:center;background:white;border-radius:18px;padding:42px 22px;margin:10px 0 20px}
.empty.record-empty{padding:38px 16px;color:#52655e}.record-empty strong{display:block;font-size:16px;margin-top:8px}.record-empty svg{stroke:currentColor;fill:none;stroke-width:1.5}.empty svg{width:44px;height:44px;color:#ab9478}
.empty h2{font-size:18px;margin:16px 0 8px}
.empty p{font-size:14px;color:var(--muted)}
.primary{background:var(--accent);color:white;border-radius:12px;padding:11px 20px;min-height:46px;margin-top:10px}
.detail-nav{display:flex;align-items:center;gap:10px;margin-bottom:20px}
.back{display:flex;align-items:center;gap:4px;min-height:44px;color:var(--accent);padding:0}
.detail-nav h2{font-size:17px;margin:0}
.detail h3{font-size:18px;line-height:1.6;margin:0 0 8px}
.answer{padding:14px;background:#f7f5f0;margin-top:10px;border-radius:10px}
.answer b{display:block;font-size:13px;margin-bottom:5px}
.formula{font-family:Georgia,"Microsoft YaHei",serif;font-size:20px;line-height:1.7}
.badge{font-size:12px;color:#39705c;background:#eef3eb;border-radius:5px;padding:3px 7px}
.badge.wrong{color:#a24332;background:#faeee7}
dialog{border:0;border-radius:22px;padding:22px;width:calc(100% - 32px);max-width:390px;color:var(--ink);box-shadow:0 15px 60px #2f24182b}
dialog::backdrop{background:#302f2e55}
dialog h2{font-size:18px;margin:0 0 16px}
.dialog-option{display:flex;justify-content:space-between;width:100%;min-height:50px;padding:12px;border-radius:10px;text-align:left;font-size:14px}
.dialog-option:hover,.dialog-option.selected{background:var(--peach);color:var(--accent)}
.dialog-close{margin-top:14px;border-top:1px solid var(--line);padding:12px 0 0;width:100%;min-height:44px;color:var(--muted)}
.capture .review{display:none}
.capture .app{max-width:none}
 @container (max-width:350px){.head{padding-left:16px;padding-right:16px}
.tabs button{padding:0 8px}
.date{font-size:12px}
.hero{padding:20px 17px}
.hero h2{font-size:23px}
.story{padding:16px}
}


.hero{background:#fff!important;border:1px solid #e7e2da;padding:19px 20px;margin-bottom:12px;border-radius:18px}
.hero .eyebrow{margin:0;color:#554c43;letter-spacing:0;font-size:15px;font-weight:600;justify-content:space-between}
.scope-tag{font-weight:400;font-size:12px;color:#84766b;background:#f6f2eb;padding:3px 8px;border-radius:6px}
.pair{display:grid;grid-template-columns:1fr 28px 1fr;gap:7px;align-items:center;margin:18px 0 14px}
.pair .oldnum{color:#958c82}
.pair strong{font-family:"Segoe UI","Microsoft YaHei",sans-serif;font-size:43px;line-height:1.15;letter-spacing:-1.5px;display:block}
.pair strong em{font-size:21px;font-style:normal;margin-left:2px}
.pair .now{color:#b84b36}
.pair small{font-size:12px;display:block;color:#7f7469;margin-top:7px}
.bridge{font-size:22px;color:#c3b6a8}
.result-change{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #eee7df;padding-top:13px;gap:6px;font-size:13px}
.delta{font-size:13px;color:#337359;font-weight:600}
.delta.down{color:#ae5438}
.delta.flat{color:#746c63}
.pill{border-radius:7px;background:#edf4ee;padding:4px 9px}
.pill.down{background:#fbede5}
.pill.flat{background:#f1eee9}
.pair-caption{font-size:12px;color:#7e756a}
.kpis{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px}
.kpi{border:1px solid #e8e1d8;background:white;border-radius:15px;padding:14px 15px;text-align:left}
.kpi .label{font-size:13px;color:#6b6056}
.kpi .big{font-size:28px;line-height:1.5;font-weight:650;font-family:"Segoe UI",sans-serif}
.kpi .big small{font-size:14px;font-weight:400}
.kpi .history{font-size:12px;color:#80766b;line-height:1.8}
.kpi .delta{display:block;font-size:12px;margin-top:5px}
.chart-box{padding:16px 14px 12px}
.chart-key{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#7e7469;margin-bottom:4px}
.chart{width:100%;height:auto;display:block;fill:none;stroke:none;overflow:visible}
.chart text{font-family:"Microsoft YaHei",sans-serif;font-size:11px;stroke:none;fill:#7a7167}
.chart .value{font-size:12px;fill:#9f4d36}
.chart-foot{font-size:12px;color:#83796d;border-top:1px solid #f0ebe5;padding-top:10px;margin-top:5px;line-height:1.7}
.subjects .subject{width:100%;display:block;padding:15px 16px;text-align:left}
.subject+.subject{border-top:1px solid var(--line)}
.subject-head{display:flex;justify-content:space-between;align-items:center;gap:7px;font-size:14px;margin-bottom:8px}
.subject-head strong{font-size:15px}
.bars{display:grid;grid-template-columns:33px 1fr 44px;gap:5px 9px;align-items:center;font-size:12px;color:#8b8074}
.track{height:7px;background:#f3eee7;border-radius:10px;overflow:hidden}
.fill{height:100%;border-radius:10px;background:#c9beb0}
.fill.current{background:#cf8061}
.rate{text-align:right;font-size:13px;color:#5e564e}
.subject-note{font-size:12px;color:#83786c;line-height:1.7;margin-top:10px}
.insight{padding:16px;background:#f0eee3;border-radius:14px}
.insight strong{font-size:15px}
.insight p{font-size:14px;color:#6e6256;line-height:1.8;margin:7px 0 0}
.result-table{width:100%;border-collapse:collapse;font-size:13px;margin-top:15px}
.result-table th{font-weight:500;color:#84776a;background:#f7f3ed}
.result-table td,.result-table th{text-align:left;padding:12px 8px;border-bottom:1px solid #ede7dd}
.result-table th:first-child{width:38%}
.detail .period-pair{font-size:13px;color:#7f7469;margin-top:6px}
.note{border-color:#cfb48a;background:#faf5e9;color:#7a6442}
.evidence-count{font-size:32px;color:#b84b36;font-weight:600;line-height:1.6}
.neutral{color:#817568!important}
.section-title .index{letter-spacing:0;font-size:12px}
.compare-hint{font-size:12px;color:#7d7369;margin:0 2px 18px;line-height:1.7}
.metric-button{display:block;width:100%;text-align:left;padding:0}
.hero .metric-button{min-height:44px}
.result-heading{font-size:18px;margin:0}
.section-title{margin-top:0}
.app{background:var(--bg)}
.tabs{background:#ebe7e0}
@container (max-width:350px){.pair strong{font-size:38px}
.kpi{padding:12px}
.result-change{font-size:12px}
.pill{padding:4px 6px}
}


.overview{background:#f1e8dc;border:1px solid #e8dcca;border-radius:18px;margin-bottom:23px;overflow:hidden}
.overview-title{display:flex;justify-content:space-between;align-items:center;padding:16px 17px 0}
.overview-title h2{font-size:16px;margin:0}
.overview-title span{font-size:12px;color:#8a7662}
.overview-grid{display:grid;grid-template-columns:1fr 1fr;margin:12px 0 4px}
.overview-cell{padding:11px 17px;text-align:left;min-width:0}
.overview-cell:nth-child(odd){border-right:1px solid #ddcdb766}
.overview-cell:nth-child(-n+2){border-bottom:1px solid #ddcdb766}
.overview-label{font-size:13px;color:#705b46}
.overview-value{font-size:28px;line-height:1.5;color:#433a31;font-family:"Segoe UI",sans-serif;font-weight:650}
.overview-value small{font-size:14px;font-weight:400;margin-left:2px}
.overview-history{font-size:12px;line-height:1.7;color:#7e6f60}
.overview-cell .delta{font-size:12px;margin-top:3px;display:block}
.overview-cell .neutral-change{color:#7c6955}
.group-title{display:flex;align-items:center;gap:9px;margin:23px 0 12px}
.group-title span{display:block;width:4px;height:17px;background:#bb7453;border-radius:3px}
.group-title h2{margin:0;font-size:18px}
.group-title small{margin-left:auto;font-size:12px;color:#8c8072}
.learning-card{background:white;border:1px solid #e8e2d9;border-radius:16px;margin-bottom:12px;overflow:hidden}
.learning-card button.whole{width:100%;text-align:left;padding:16px;display:block}
.module-head{display:flex;align-items:center;gap:9px;margin-bottom:13px}
.module-head .module-icon{width:32px;height:32px;border-radius:10px;background:#f8ede1;display:grid;place-items:center;color:#a56732}
.module-head .module-icon.blue{background:#eaf0f5;color:#527b8d}
.module-head .module-icon.green{background:#edf2e8;color:#63824a}
.module-head .module-icon.purple{background:#f1edf6;color:#826792}
.module-head strong{font-size:15px;font-weight:600}
.module-head small{font-size:12px;color:#8b7c6e;margin-left:auto}
.module-head>svg{width:15px;color:#9c8d7c;margin-left:auto}
.result-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.result-item label{font-size:12px;color:#84786c;display:block}
.result-pair{display:flex;gap:8px;align-items:baseline;margin:4px 0;font-family:"Segoe UI",sans-serif;font-size:24px;font-weight:650}
.result-pair .past{color:#938c83;font-size:20px;font-weight:400}
.result-pair .arrow{color:#c2b8ab;font-size:15px;font-weight:400}
.result-pair .present{color:#a95136}
.result-pair em{font-style:normal;font-size:13px;font-weight:400}
.result-item .delta{font-size:12px}
.module-context{border-top:1px solid #f0eae2;padding-top:10px;margin-top:12px;font-size:12px;color:#807363;line-height:1.75}
.module-context.attention{color:#a3543a}
.flat-row{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-top:1px solid #eee7de;font-size:13px;color:#716252;min-height:46px;width:100%;text-align:left}
.flat-row svg{width:16px}
.dual-counter{display:flex;align-items:center;gap:13px;margin:0 0 12px}
.counter{display:flex;align-items:baseline;gap:4px}
.counter strong{font-family:"Segoe UI",sans-serif;font-size:27px;line-height:1.3}
.counter.old{color:#9d958c}
.counter.current{color:#514234}
.counter small{font-size:12px;color:#897c6e}
.dual-counter .arrow{color:#c0b4a5;font-size:20px}
.mini-change{margin-left:auto;font-size:12px;color:#8a7258}
.content-row{display:flex;gap:8px;align-items:center;font-size:13px;color:#706252;line-height:1.7}
.content-row+.content-row{margin-top:6px}
.content-row .dot{height:5px;width:5px;background:#c0a788;border-radius:50%;flex-shrink:0}
.source-note{font-size:12px;color:#8b7d6b;margin-top:10px;line-height:1.65}
.homework-progress{height:6px;border-radius:8px;background:#f2ece3;margin-top:12px;overflow:hidden}
.homework-progress div{height:100%;background:#71917a;border-radius:8px}
.tight-stats{display:grid;grid-template-columns:1fr 1fr}
.tight-stat{padding:15px 16px;text-align:left}
.tight-stat+.tight-stat{border-left:1px solid #eee6dc}
.tight-stat .module-head{margin-bottom:7px}
.tight-stat .result-pair{gap:7px}
.tight-stat p{margin:5px 0 0;font-size:12px;color:#837361}
.trend-controls{display:flex;gap:5px;background:#f1ece5;border-radius:10px;padding:3px;margin-bottom:10px}
.trend-controls button{flex:1;min-height:44px;font-size:13px;border-radius:8px}
.trend-controls button[aria-selected=true]{background:white;font-weight:600;color:#aa5038}
.overview button:focus-visible{outline-offset:-4px}
.report-note{background:#eaf0e6;padding:15px 16px;border-radius:14px;margin-top:22px}
.report-note h2{font-size:15px;margin:0 0 6px;color:#436448}
.report-note p{margin:0;font-size:14px;line-height:1.85;color:#5d705b}
.score-pair{display:flex;align-items:center;gap:18px}
.score-pair .result-pair{font-size:30px}
.score-pair .score-caption{font-size:12px;color:#84776c;margin-left:auto}
.skills{display:flex;gap:6px;margin-top:11px;flex-wrap:wrap}
.skills span{background:#f5f1eb;font-size:12px;color:#83705e;padding:3px 7px;border-radius:5px}
.part-missing{background:#fcf6e9;font-size:13px;color:#8d6a36;padding:13px 16px}
.activity-table{font-size:13px;line-height:1.7}
.activity-table td{padding:11px 7px}
.feedback-header{font-size:12px;color:#968978;letter-spacing:1px;margin-bottom:12px}
@container (max-width:350px){.overview-cell{padding:10px 13px}
.overview-value{font-size:26px}
.result-pair{font-size:22px;gap:5px}
.result-pair .past{font-size:18px}
.learning-card button.whole{padding:14px}
.result-grid{gap:9px}
}

.subject-breakdown{border-top:1px solid #eee7de}
.subject-breakdown summary{font-size:13px;color:#897764;min-height:44px;padding:10px 16px;cursor:pointer}
.subject-breakdown .flat-row{font-size:13px}
.subject-breakdown .flat-row strong{font-weight:500}

/* V3.1：可读性、分对象点击及窄屏处理 */
.overview-history,.overview-title span{color:#74624f}
.overview-cell{padding-top:9px;padding-bottom:9px}
.overview-grid{margin-top:7px}
.overview-label{color:#6c5843}

.result-pair .past,.counter.old{color:#72685e}
.module-head small,.result-item label,.metric-label,.module-context,.source-note,.content-row,.tight-stat p,.score-caption,.mini-change,.counter small,.group-title small,.chart-key,.chart-foot,.coverage{color:#756657}

.practice-:host{padding:16px}
.metric-tile{display:block;text-align:left;padding:0;min-width:0;min-height:94px;border-radius:8px}
.metric-tile:hover{background:#faf7f2}
.metric-label{display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:12px}
.metric-label svg{width:14px;height:14px;color:#756657}
.metric-tile:focus-visible{outline-offset:3px}

.module-head{min-width:0}
.module-head strong{word-break:keep-all}
.module-icon{flex-shrink:0}
.module-head small{text-align:right;line-height:1.6}
.dual-counter,.score-pair{flex-wrap:wrap}
.trend-controls button{white-space:nowrap}
.tight-stat .module-head{gap:7px}
.tight-stat .module-head>svg{width:14px}
.tight-stat p{line-height:1.8}
.detail .card.pad p{font-size:16px;line-height:1.8}

@container (max-width:360px){.tight-stats{grid-template-columns:1fr!important}
.tight-stat+.tight-stat{border-left:0;border-top:1px solid #eee6dc}
.tight-stat .module-head{margin-bottom:5px}
.tight-stat .module-head strong{white-space:nowrap}
.tight-stat .result-pair{display:inline-flex;margin-right:10px}
.tight-stat p{margin:5px 0}
.practice-:host{padding:14px}
.result-pair{column-gap:4px;flex-wrap:wrap}
.score-pair .result-pair{flex-wrap:nowrap}
.flat-row{gap:8px}
.flat-row span{min-width:0}
}

.chart text,.chart .value{font-size:16px}
.result-pair .past,.result-pair .present{white-space:nowrap}
.overview-grid:has(>.overview-cell:nth-child(2):last-child) .overview-cell{border-bottom:0}


:host{--bg:#f6f7f4;--ink:#243b36;--accent:#a34b2b;--green:#126957;--teal:#137966;--prev:#a9beb7;--line:#e4e9e5}

:host{font-variant-numeric:tabular-nums}
.avatar{background:#d9ece4;color:#226957}
.head .sub,.group-title small,.module-context,.coverage{color:#596963}
.brand{color:var(--teal)}
.toolbar{padding-bottom:12px}
.tabs,.trend-controls{background:#fff5ea}
.tabs button[aria-selected=true],.trend-controls button[aria-selected=true]{color:#125f50}
.overview,.learning-card{background:#fff;border:1px solid #e1e8e4;border-radius:18px;box-shadow:0 3px 9px #1f473504}
.overview{margin-bottom:0}
.overview-title{padding:15px 16px 11px;background:linear-gradient(105deg,#e0f1e9,#edf5ed)}
.overview-title h2{font-size:17px}
.overview-title span{display:flex;align-items:center;color:#435f56;font-size:13px}
.overview-title i{width:10px;height:10px;display:inline-block;margin-right:5px;border-radius:3px;background:var(--prev)}
.overview-title i+i{background:var(--teal)}
.overview-grid{margin:0}
.overview-cell{position:relative;padding:13px 15px;line-height:1.5}
.overview-cell:nth-child(odd),.overview-cell:nth-child(-n+2){border-color:#e6ebe8}
.overview-label{font-size:14px;color:#354d45;font-weight:600}
.overview-value{font-size:28px;color:#183f37;line-height:1.4;margin:3px 0 1px}
.overview-history,.overview-cell .neutral-change{color:#5e6c66}
.twins{position:absolute;display:flex;align-items:end;gap:4px;height:42px;right:16px;top:43px}
.twins i{background:var(--prev);border-radius:3px 3px 0 0;width:11px}
.twins i+i{background:var(--teal)}
.overview-cell:hover,.swing:hover{background:#f4faf6}
.group-title{margin:19px 0 9px}
.group-title h2{font-size:17px}
.group-title span{background:var(--teal);height:15px}
.differences{padding:10px 15px 3px}
.axis,.swing{display:grid;grid-template-columns:102px 1fr 46px 12px;gap:7px;align-items:center;width:100%;text-align:left;padding:0}
.axis{font-size:12px;color:#60716c;padding:1px 0 7px}
.axis span:nth-child(2){text-align:center;white-space:nowrap}
.axis span:last-child,.swing strong{text-align:right}
.swing{border-top:1px solid #edf0ec;min-height:61px}
.swing b{font-size:15px}
.swing small{display:block;color:#586962;font-size:13px;white-space:nowrap}
.swing svg{width:14px;color:#667871}
.balance{position:relative;height:10px;background:#f2f4f1;border-radius:4px}
.balance:before{content:'';position:absolute;left:50%;top:-7px;height:24px;width:1px;background:#99ada5}
.balance i{position:absolute;height:100%;background:var(--teal);border-radius:3px}
.swing.fall i{background:#d87345}
.swing strong{color:#176e5c;font-size:16px}
.swing.fall strong{color:#ae4824}
.swing.flat strong{color:#596963;font-size:14px}
.chart .value{fill:#165d50}
.report-note{background:#e5f2ea}
.result-pair .present{color:#176655}

@container (max-width:360px){.overview-cell{padding:11px}
.twins{right:10px;gap:3px;height:34px;top:41px}
.twins i{width:8px}
.overview-value{font-size:24px}
.differences{padding:10px 11px 3px}
.axis,.swing{grid-template-columns:92px 1fr 39px 11px;gap:4px}
.swing small{font-size:12px}
.overview-cell .delta{font-size:12px}
}



.parent-rule{font-size:13px;color:#53665e;margin:1px 0 9px}
.overview-label{letter-spacing:-.2px}


.overview .overview-grid{display:block;padding:0 16px}
.overview .compare-row:nth-child(n){display:block;width:100%;padding:12px 0;border:0;border-bottom:1px solid #e8ede9;border-radius:0;min-height:54px}
.overview .compare-row:last-child{border-bottom:0}
.row-cap,.bar-line{display:flex;align-items:center}
.row-cap{gap:6px;margin-bottom:5px;color:#233d35}
.row-cap strong{font-size:15px}
.row-cap>span{margin-left:auto;color:#40635b;font-size:13px}
.row-cap svg{width:14px;height:14px;color:#687b75}
.row-cap .delta{margin:0;font-size:13px}
.bar-line{gap:10px;color:#536961;font-size:13px;line-height:21px}
.bar-line>span:first-child{width:2em}
.bar-line b{font:500 14px/21px "Segoe UI","Microsoft YaHei",sans-serif;min-width:53px;text-align:right}
.bar-line.latest b{font-weight:700;color:#134e43;font-size:16px}
.bar-rail{flex:1;height:10px;border-radius:3px;overflow:hidden;background:#eff3f0;position:relative}
.bar-rail i{display:block;height:100%;background:#9fbab1;border-radius:3px}
.latest .bar-rail i{background:#137966}
.quantity .bar-rail i{background:#afbdd0}
.quantity .latest .bar-rail i{background:#50749a}
.quantity .latest b{color:#355d81}
.quantity .bar-rail{background:#eff2f6}
.plain-values{font-size:14px;color:#536961}
.overview .compare-row:focus-visible{outline-offset:-1px}
@container (max-width:350px){.overview .overview-grid{padding:0 11px}
.row-cap strong{font-size:14px}
.row-cap>span,.row-cap .delta{font-size:12px}
.row-cap{gap:3px}
.bar-line{gap:6px}
}



.overview.snapshot{border:none;background:transparent;box-shadow:none;overflow:visible;display:grid;gap:10px}
.snapshot .overview-cell:nth-child(n){width:100%;border:0;border-radius:18px;overflow:hidden;text-align:left;padding:15px;box-shadow:0 2px 7px #1c3d3307}
.snapshot .feature:nth-child(n){position:relative;background:linear-gradient(120deg,#134f46,#186856);color:white;padding:17px 18px 14px}
.feature-label{font-size:13px;color:#d6f0e3;display:flex;align-items:center;gap:3px}
.feature-label svg{width:14px;height:14px}
.flight{position:absolute;right:1px;top:0;width:92px;height:61px;stroke:none}
.feature h2{font-size:21px;line-height:1.45;margin:7px 0 16px;position:relative;letter-spacing:-.5px}
.feature:not(.day) .flight{width:68px;top:-10px}
.task-pairs{display:grid;gap:9px}
.task-line{display:grid;grid-template-columns:28px minmax(0,1fr) 42px 52px;align-items:center;gap:7px;font-size:13px}
.task-line b,.task-line strong{text-align:right;font-size:15px;font-weight:600;font-family:"Segoe UI",sans-serif}
.task-line strong{font-size:16px}
.prior-line{color:#d4e9df}
.task-units{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:4px}
.task-units i{background:#b8f0c3;color:#185241;display:grid;place-items:center;border-radius:4px;height:19px;font-style:normal}
.prior-line i{background:#95bfb0}
.day .task-units i{height:24px;border-radius:6px}
.task-units i.late{background:#ffffff13;color:#d8e6e1;border:1px dashed #9cc5b8;font-size:13px}
.task-units svg{width:100%;max-width:17px;height:auto;stroke-width:2.6}
.month .task-units i{height:8px;border-radius:2px}
.feature-foot{margin-top:14px;padding-top:11px;border-top:1px solid #ffffff35;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px;font-size:12px;color:#e2f1ea}
.snapshot .feature .delta{color:#fff1be;font-size:13px;margin:0}
.snapshot .score-row:nth-child(n){display:flex;align-items:center;gap:14px;background:white;border:1px solid #e3e9e3}
.score-wheel{position:relative;display:grid;place-items:center;width:76px;aspect-ratio:1;flex:none}
.score-wheel svg{position:absolute;width:100%;height:100%;transform:rotate(-90deg);stroke-width:9;stroke-linecap:round}
.score-wheel b{font:700 19px "Segoe UI",sans-serif;color:#155e50;letter-spacing:-.6px}
.score-text{font-size:14px;line-height:1.7}
.score-text strong{font-size:16px}
.score-change{color:#596863;font-size:12px;display:flex;align-items:center;flex-wrap:wrap;gap:0 9px}
.score-change .delta{margin:0;color:#176959}
.score-row>svg{width:14px;color:#647970;margin-left:auto}
.little-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.snapshot .little:nth-child(n){background:#e6eef7;color:#244969;padding:13px 15px}
.snapshot .reading:nth-child(n){background:#f9ecd9;color:#76421e}
.little-title{display:flex;gap:6px;align-items:center;font-size:14px;font-weight:600}
.little-title svg{width:18px;height:18px}
.little-number{display:flex;align-items:baseline;gap:4px;font-size:14px}
.little-number b{font:700 28px/1.45 'Segoe UI',sans-serif}
.little-number em{font-style:normal;font-size:13px;margin-left:auto}
.was,.waiting{font-size:13px}
.snapshot button:hover{filter:brightness(.975)}
.waiting{display:block;margin-top:14px}

@container (max-width:365px){.snapshot .feature:nth-child(n){padding:14px 12px}
.feature h2{font-size:18px}
.feature .flight{width:65px;top:-9px}
.task-line{gap:4px;grid-template-columns:27px 1fr 37px 47px}
.task-line b,.task-line strong{font-size:14px}
.task-units{gap:2px}
.task-units i{height:15px}
.snapshot .score-row:nth-child(n){padding:12px 10px;gap:8px}
.score-wheel{width:60px}
.score-wheel b{font-size:16px}
.score-text{font-size:13px}
.score-row>svg{display:none}
.snapshot .little:nth-child(n){padding:12px 10px}
.little-title{font-size:13px;gap:4px}
.little-title svg{width:15px}
.little-pair{gap:7px}
.little-number b{font-size:24px}
.little-number em{font-size:12px}
.feature-foot{font-size:12px}
.snapshot .feature .delta{font-size:12px}
}



@container (max-width:374px){.little-title svg{display:none}
.little-title{font-size:13px}
.snapshot .little:nth-child(n){padding:12px 9px}
}


.task-units i.unknown,.task-units i.unfinished{background:transparent;border:1px dashed #b8dbd1;color:white}
.task-units i.delayed{background:#ffce85;color:#60390b;font-style:normal;font:700 13px/1 "Segoe UI Symbol",sans-serif}
.feature-foot .key-late:before,.feature-foot .key-left:before{content:"";display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;background:#ffce85}
.feature-foot .key-left:before{background:transparent;border:1px dashed #b8dbd1}
.snapshot .feature:not(.day) .flight{top:-16px;width:61px}
.feature:not(.day) h2{font-size:clamp(17px,5vw,21px);text-wrap:balance}
.snapshot .feature-foot{row-gap:6px}
.report-note{margin:12px 0 20px;padding:14px 16px}
.report-note h2{font-size:15px}
.report-note p{font-size:15px;line-height:1.75}
.score-text>div{ text-wrap:pretty }



.task-units i.unknown{border:none;background:repeating-linear-gradient(135deg,#ffffff10 0 3px,#ffffff3a 3px 5px)}



.app .head{display:none}
.app .toolbar{padding:14px 16px 11px}
.discovery{display:block;position:relative;text-align:left;width:100%;padding:15px 18px 16px;margin-bottom:12px;border-radius:18px;color:#174e42;background:linear-gradient(115deg,#dcefe5,#eef5eb);border:1px solid #d7e8de}
.discovery.week{background:linear-gradient(115deg,#deecf6,#f0f5fa);color:#204f70;border-color:#d7e5ee}
.discovery.month{background:linear-gradient(115deg,#f9e8d3,#fff5e5);color:#77421f;border-color:#efdfc9}
.caption{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:bold;letter-spacing:1px}
.caption svg{width:15px;height:15px}
.discovery strong{font-size:20px;letter-spacing:-.4px;line-height:1.45;margin:6px 0 5px;display:block;text-wrap:balance}
.finding{display:block;font-size:14px;line-height:1.65;text-wrap:pretty}
.ratePanel .overview-title{background:white;border-bottom:1px solid #edf0ed;padding:12px 16px 10px}
.ratePanel .compare-row:nth-child(n){padding:10px 0}
.ratePanel .row-cap{margin-bottom:3px}
.taskState{font-size:13px;color:#865326;display:block;text-align:right;margin-top:4px}
.countPanel{padding:0 15px}
.countLine{width:100%;padding:0;display:grid;grid-template-columns:1fr 17% 18% 18% 12px;align-items:center;gap:4px;min-height:49px;text-align:right;font-size:14px;line-height:1.55;border-top:1px solid #e9eee9;font-variant-numeric:tabular-nums}
.countLine span:first-child{text-align:left;font-weight:500}
.countLine span:nth-child(2),.countLine span:nth-child(4){color:#5c6d65;font-size:13px}
.countLine b{color:#174e42;font-size:15px}
.countLine svg{width:13px;height:14px;color:#74887f}
.countLine small{grid-column:1/-1;text-align:left;color:#50655d;font-size:13px;margin:0 0 10px}
.countLine:has(small){padding-top:9px}
.countLine.colHead{font-size:13px;min-height:38px;color:#62736b;border:0}
.countLine:hover,.discovery:hover{filter:brightness(.98)}
.tipBox{margin:14px 0 0;padding:14px 16px;border-radius:15px;background:#f9eedf;color:#704422}
.tipBox strong{font-size:14px}
.tipBox p{margin:3px 0 0;font-size:15px;line-height:1.7}
.dailySubjects{border:1px solid #e3e9e3;border-radius:15px;background:white;margin-top:12px}
.dailySubjects summary{cursor:pointer;font-size:14px;line-height:46px;padding:0 15px}
.dailySubjects .differences{border:0;margin:0}
.coverage{margin:0;display:flex;align-items:baseline;justify-content:center;padding:5px 0;flex-wrap:wrap}
.coverage button{min-height:44px;font-size:13px;padding:0 4px}
.chart-box .chart{max-height:177px}
.chart-foot{font-size:13px}
.chart-box{padding-bottom:10px}
.group-title{margin:16px 0 8px}
.app .body{padding-bottom:8px}

@container (max-width:360px){.app .toolbar{padding:9px 10px}
.app .body{padding:0 10px 10px}
.countPanel{padding:0 10px}
.countLine{grid-template-columns:1fr 16% 17% 18% 10px;gap:3px;font-size:13px}
.countLine b{font-size:14px}
.discovery{padding:13px}
.discovery strong{font-size:18px}
.coverage button{font-size:12px}
.ratePanel .row-cap>span{font-size:12px}
}



.weeklyTrend{background:white;border:1px solid #e3e9e3;border-radius:15px;margin:12px 0}
.weeklyTrend summary{padding:0 15px;line-height:46px;font-size:14px;cursor:pointer}
.weeklyTrend .chart-box{border:0;margin:0;padding-top:4px}
.countLine b{white-space:nowrap}


.app .toolbar{padding:8px 14px}
.app .body{padding:0 13px 6px}
.discovery{padding:12px 16px;margin-bottom:10px}
.discovery strong{margin:3px 0 6px;font-size:19px}
.smallChart{display:grid;gap:4px;margin:8px 0}
.smallChart div{display:grid;grid-template-columns:32px 1fr 77px;gap:6px;font-size:13px;align-items:center}
.smallChart i{background:#ffffffa1;border-radius:4px;overflow:hidden}
.smallChart u{display:block;background:currentColor;height:10px;border-radius:4px}
.smallChart div:first-child:not(:last-child) u{opacity:.44}
.smallChart b{text-align:right;font-size:14px}
.tinyMonths{display:flex;gap:8px;margin:6px 0}
.tinyMonths span{display:grid;align-content:end;flex:1;text-align:center;font-size:12px}
.tinyMonths b{font-size:13px}
.tinyMonths i{background:#d9a271;width:55%;margin:2px auto;border-radius:4px 4px 0 0}
.tinyMonths span:last-child i{background:#ac582f}
.discovery .finding{font-size:13px}
.lineB{width:100%;display:grid;grid-template-columns:1fr 23% 24% 12px;align-items:center;gap:5px;min-height:44px;padding:0;text-align:right;border-bottom:1px solid #ebefec;font-size:14px}
.lineB span:first-child{text-align:left}
.lineB span:nth-child(2){color:#5c6a64}
.lineB b{color:#1a5549}
.lineB svg{width:13px;color:#69817b}
.lineB small{grid-column:1/-1;color:#885023;font-size:13px;margin:-2px 16px 8px 0}
.lineB:has(small){padding-top:8px}
.lineB:last-child{border-bottom:0}
.lineB.headings{font-size:13px;color:#566c62;min-height:34px}
.lineB.headings span:first-child{font-weight:bold;color:#24473a}
.ratePanel .compare-row:nth-child(n){padding:8px 0}
.ratePanel .row-cap{margin:0}
.ratePanel .bar-line{line-height:19px}
.extras{margin:10px 0 0;background:#fff;border-radius:15px;border:1px solid #e0e8e3}
.extras summary{padding:0 13px;cursor:pointer;line-height:45px;font-size:14px}
.extras .group-title{margin:10px 12px}
.extras .group-title:first-of-type{display:none}
.extras .learning-card{border:none;margin:0}
.coverage{padding:0}
.lineB:hover{background:#f3f9f6}
@container (max-width:360px){.lineB{font-size:13px;gap:2px}
.discovery strong{font-size:18px}
.app .body{padding:0 9px}
.extras summary{font-size:13px}
.tinyMonths{gap:2px}
.app .toolbar{padding:7px 9px}
}



.app .toolbar{padding:11px 15px}
.app .body{padding:0 15px 12px}
.discovery{padding:16px 17px 14px;border-radius:18px;margin:0}
.discovery strong{font-size:21px;line-height:1.45;margin:7px 0 9px}
.discovery .finding{font-size:14px;line-height:1.6}
.smallChart{gap:8px;margin:13px 0}
.smallChart div{font-size:14px}
.smallChart i{height:12px}
.smallChart u{height:100%}
.tinyMonths{margin:13px 0 8px}
.tinyMonths b{font-size:15px}
.tinyMonths i{margin:5px auto;border-radius:5px 5px 0 0}
.traces{padding:0 15px}
.evidence{display:flex;width:100%;align-items:center;gap:10px;text-align:left;padding:13px 0;border-bottom:1px solid #e5eae6}
.evidence:last-child{border-bottom:none}
.evidence i{width:34px;height:34px;display:grid;place-items:center;flex:none;background:#e5f0e8;color:#2a705d;border-radius:11px}
.evidence.ai i{background:#f1ebf6;color:#73528e}
.evidence.courses i{background:#e9f1f9;color:#3a698b}
.evidence b,.evidence small{display:block}
.evidence b{font-size:15px}
.evidence small{font-size:13px;color:#556961;margin-top:3px;line-height:1.75}
.evidence em{font-weight:600;white-space:nowrap;color:#245c4e;font-size:14px;font-style:normal;margin-left:auto}
.evidence>svg{width:13px;color:#76857f}
.evidence:hover{background:#f8faf7}
.contextLine{padding:10px 0 12px;font-size:14px;border-top:1px solid #e6ece7;color:#5e5249}
.conversation{background:#fcf0de;border-radius:16px;padding:16px 18px;color:#694020;margin-top:16px}
.conversation b{font-size:14px}
.conversation p{font-size:17px;line-height:1.6;font-weight:600;margin:5px 0}
.conversation small{font-size:14px;line-height:1.7;color:#725338}
.ratePanel .compare-row:nth-child(n){padding:11px 0}
.ratePanel .lineB{min-height:47px}
.group-title{margin-top:19px}
.trend-controls:has(button:nth-child(2):last-child){grid-template-columns:1fr 1fr}
.coverage{margin-top:7px}
.chart-box .chart{max-height:none}
.lineB small{margin-top:0}

@container (max-width:360px){.app .body{padding:0 10px}
.discovery strong{font-size:18px}
.discovery{padding:13px}
.traces{padding:0 11px}
.evidence{gap:6px}
.evidence b{font-size:14px}
.evidence i{width:29px;height:29px}
.evidence small{font-size:13px}
.tinyMonths b{font-size:13px}
}



.allSubjects,.matches>button:not(.courseRow){display:flex;width:100%;justify-content:center;align-items:center;gap:6px;color:#156758;min-height:48px;border-top:1px solid #e6ebe9;font-size:15px;font-weight:600}
.allSubjects svg,.courseRow svg{width:14px}
.archiveTop,.matches{padding:15px;background:white;border-radius:17px;margin:10px 0;border:1px solid #e4eae7}
.archiveTop small,.matches small,.matchHead{color:#586961;font-size:13px}
.archiveTop h3{margin:3px 0;font-size:21px}
.archiveTop p{margin:4px 0 12px;font-size:14px;color:#466158}
.archiveTop input,.archiveTop select{width:100%;border:1px solid #d9e3de;border-radius:11px;min-height:44px;font:inherit;background:#f6f8f6;padding:7px 10px;color:#26463c}
.categories{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}
.categories button{background:#f0f3ef;padding:0 10px;border-radius:12px;font-size:13px;min-height:44px}
.categories button[aria-pressed=true]{background:#185f50;color:#fff}
.mix{display:flex;gap:3px;margin:13px 0 16px}
.mix i{height:10px;border-radius:3px}
.mix i:first-child,.dot0{background:#328478}
.mix i:nth-child(2),.dot1{background:#d59359}
.mix i:nth-child(3),.dot2{background:#6086aa}
.mix i:nth-child(4),.dot3{background:#947bb2}
.categories button:not(:first-child):before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;background:#328478}
.categories button:nth-child(3):before{background:#d59359}
.categories button:nth-child(4):before{background:#6086aa}
.categories button:nth-child(5):before{background:#947bb2}
.categories button[aria-pressed=true]:before{background:white}
.article,.courseRow{display:flex;gap:10px;text-align:left;align-items:center;width:100%;padding:11px 0;border-top:1px solid #e7ece9;font-size:15px}
.article i{height:10px;width:10px;flex:none;border-radius:50%}
.matches small{display:block}
.matchHead{margin-bottom:10px}
.courseRow em{font-style:normal;color:#166e55;margin-left:auto;font-weight:bold;font-size:14px}
.courseRow em.down{color:#a24724}
.courseRow em.plain{color:#576961}
.archive .detail-nav{position:sticky;top:65px;background:var(--bg);z-index:2}
.matches{padding-bottom:6px}
.courseRow:hover{background:#f3f8f4}



:host{display:block;min-height:100%;container-type:inline-size}.app{max-width:none;min-height:0}.app .toolbar{top:0}.archive .detail-nav{top:70px}.app .head{display:none}.detail .detail-nav,.archive .detail-nav{display:none;position:sticky;top:0;z-index:4;background:var(--bg);min-height:48px}.detail .detail-nav .back{min-height:44px}.timeline-link{width:100%;display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:14px;min-height:48px;background:white;font-size:15px;margin-top:12px}.timeline-link small{color:#53665e}.app .body{padding-bottom:18px}.toolbar:has(+ .body .detail){display:none}.detail{padding-top:10px}.report-child{padding:11px 15px 2px;font-size:14px;font-weight:600}.app .coverage{padding-bottom:15px}.matches{padding-bottom:12px}.detail h3{font-size:18px}.smallChart i{min-width:0}.tabs button{min-width:44px}.bar-line b{min-width:50px}
/* 家长成长报告 · 浅杏 */
:host{--bg:#fff8f0;--ink:#35281e;--green:#ad480e;--muted:#726154;--line:#f5e6d9;--accent:#b64709;--peach:#ffead7}
.app .toolbar{background:#fff8f0;padding:7px 14px 10px}.app .tabs{background:#ffebd6;padding:3px;border-radius:12px}.app .tabs button{min-height:38px;font-size:14px;color:#694f3b}.app .tabs button[aria-selected=true]{background:white;color:#ae490d;border-radius:9px;box-shadow:0 2px 6px #92451114}.app .body{padding:0 14px 20px}.app .date{color:#675243}
.app .discovery{background:linear-gradient(117deg,#ffe9cf,#ffdbb5 60%,#ffca94);border:0;color:#693110;border-radius:18px}
.app .growth-hero{padding:13px 16px;display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:147px;overflow:hidden;position:relative}
.growth-hero:after{content:'';position:absolute;pointer-events:none;inset:65% -10% -85% -30%;transform:rotate(-14deg);border-radius:50%;border:1px solid #fff8;box-shadow:0 -13px #ffffff26}
.growth-hero>div{position:relative;z-index:1}.growth-hero>div:first-child>span{font-size:12px;color:#865022}.growth-hero>div:first-child>b{display:block;font-size:16px;line-height:1.4;margin:3px 0}
.growth-hero .growth-amount{font-size:32px;line-height:1.26;color:#a13f09;font-weight:700}.growth-hero .growth-amount small{font-size:14px;font-weight:500;color:#693110}.growth-hero em{display:inline-block;font:normal 12px/22px "Microsoft YaHei",sans-serif;background:#ffffffbd;padding:1px 7px;border-radius:6px;margin-top:5px}
.growth-ring{width:29cqw;aspect-ratio:1;flex:none;display:grid;place-items:center;border-radius:50%;background:conic-gradient(#ff9442 var(--rate),#ffffffab 0);box-shadow:0 6px 16px #c176231a;transform:rotate(-30deg)}
.growth-ring div{display:grid;place-content:center;text-align:center;font-size:12px;width:82%;height:82%;transform:rotate(30deg);background:#fffdfb;border-radius:50%}.growth-ring b{font:bold 22px/1.4 Arial;color:#ad470f}
.growth-months{display:flex;gap:6px;align-items:end;text-align:center;font-size:12px}.growth-months i{display:block;background:linear-gradient(#ff8d36,#ffb966);border-radius:5px 5px 0 0;width:16px;margin:4px auto}
.growth-quick,.reportPanel,.app .chart-box,.app .conversation,.app .timeline-link{border:0;background:white;border-radius:17px;box-shadow:0 3px 12px #a85c1810;margin:11px 0 0;padding:11px 14px}
.growth-quick{display:flex;padding:12px 3px}.growth-quick button{flex:1;text-align:center;font-size:12px;color:#645349;padding:0}.growth-quick span{display:flex;align-items:center;justify-content:center;gap:4px}.growth-quick i{display:grid;place-items:center;background:#ff994d;border-radius:8px;width:24px;height:24px;color:white}.growth-quick svg{height:16px;width:16px}.growth-quick button:nth-child(2) i{background:#f38277}.growth-quick button:nth-child(3) i{background:#36b7a6}.growth-quick button:nth-child(4) i{background:#ffb535}.growth-quick b{display:block;margin-top:6px;font:bold 21px Arial;color:#34271f}.growth-quick small{font:12px "Microsoft YaHei";margin-left:3px}
.growth-title,.growth-subject,.growth-book,.growth-row,.growth-mix,.growth-essay span{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;font-size:14px;text-align:left}.growth-title{min-height:30px}.growth-title h2{margin:0;border-left:4px solid #ff9d51;line-height:17px;padding-left:7px;font-size:15px}.reportPanel small{font-size:12px;color:#736459}.reportPanel .allSubjects{width:auto;margin:0;min-height:36px;color:#a74710;border:none;background:none;padding:0;font-size:13px}
.growth-subject,.growth-book,.growth-row,.growth-essay span{min-height:39px;padding:4px 0}.growth-subject i{flex:1;height:8px;border-radius:9px;background:#f8eee5}.growth-subject u{display:block;border-radius:9px;height:100%;background:linear-gradient(90deg,#ffcc83,#ff9642)}.growth-subject span{text-align:right;font-size:12px;min-width:85px}.growth-subject strong{min-width:47px;text-align:right}.growth-up{color:#047364}.growth-down{color:#be402e}.growth-book svg{color:#f38277;width:19px;height:19px}.growth-book small{margin-left:auto;white-space:nowrap}.growth-essay{width:100%}.growth-row{display:grid;grid-template-columns:1fr auto 92px;text-align:right}.growth-row span{text-align:left}.growth-row em{grid-column:1/-1;font:12px/1.5 "Microsoft YaHei";color:#795e46;text-align:left}
.growth-mix{justify-content:space-around;padding:7px 0}.growth-mix>span{display:grid;place-items:center;width:28cqw;aspect-ratio:1;border-radius:50%}.growth-mix>span b{display:grid;place-items:center;border-radius:50%;width:67%;height:67%;background:white;font-size:13px}.growth-mix>div{width:52%;line-height:2}.growth-mix i{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:3px}.growth-mix>div b{float:right}
.app .conversation{background:linear-gradient(110deg,#fff,#ffefdb)}.app .conversation p{font-size:15px}.app .group-title span{background:#ff9d51}.app .trend-controls button[aria-selected=true],.app .categories button[aria-pressed=true]{background:#ffead2;color:#a63f08}.app .chart .value{fill:#a44710}.app .chart-box{margin-top:5px}.app .chart text{font-size:14px}.app .chart-foot{font-size:12px}.app .card,.app .archiveTop,.app .matches{border-color:#f5e6d9}.app .mix i:nth-child(1),.app .dot0{background:#ff994d}.app .mix i:nth-child(2),.app .dot1{background:#f38277}.app .mix i:nth-child(3),.app .dot2{background:#43b7a1}.app .mix i:nth-child(4),.app .dot3{background:#f7b025}
@container(max-width:340px){.app .body{padding:0 9px 18px}.app .growth-hero{padding:12px}.growth-hero>div:first-child>b{font-size:14px}.growth-quick span{flex-direction:column}.growth-subject{gap:4px}.growth-months{gap:3px;font-size:11px}.growth-ring b{font-size:18px}}
.app .categories button:nth-child(2):before{background:#ff994d}.app .categories button:nth-child(3):before{background:#f38277}.app .categories button:nth-child(4):before{background:#43b7a1}.app .categories button:nth-child(5):before{background:#f7b025}
.app .archiveTop input,.app .archiveTop select,.app .categories button[aria-pressed=false]{background:#fff8ef;border-color:#f1dfc9}
.app .group-title h2{font-size:16px}.app .chart-box .chart{max-height:157px}
.app .growth-quick button:focus-visible,.app button:focus-visible{outline:2px solid #af470c;outline-offset:1px}
.trend-heading{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:6px}.trend-heading h2{font-size:15px;border-left:4px solid #ff9d51;padding-left:7px;margin:0;line-height:18px}.trend-heading .trend-controls{margin:0;padding:2px;gap:1px}.trend-heading .trend-controls button{min-height:38px;min-width:48px;padding:0 7px}.app .chart-box{margin-top:11px}.app .chart-box .chart{max-height:148px}.app .chart-box .chart text{font-size:14px}.app .chart-box .chart-key{margin-bottom:0}
@container(max-width:320px){.trend-heading .trend-controls button{min-width:42px;padding:0 4px}.trend-heading h2{font-size:14px}}
.growth-quick{align-items:flex-start}.growth-quick button{min-width:0}.growth-quick button:nth-child(n+3){flex-grow:1.24}.growth-quick button>span:first-child{white-space:nowrap}@container(max-width:355px){.growth-quick span{flex-direction:column}}
.course-details .result-table{table-layout:fixed;width:100%}.course-details .result-table td,.course-details .result-table th{padding:10px 3px;font-size:13px;overflow-wrap:anywhere;text-align:center}.course-details .result-table td:first-child,.course-details .result-table th:first-child{text-align:left;width:30%}
.play-bars{display:flex;align-items:end;margin:14px 0 0;gap:3px}.play-bars>div{flex:1;min-width:0;text-align:center;font-size:13px;color:#99410c}.play-bars i{display:block;max-width:28px;width:62%;margin:5px auto;background:linear-gradient(#ff994d,#ffcf8c);border-radius:6px 6px 1px 1px}.play-bars small{white-space:nowrap}
@container(max-width:350px){.course-details .result-table td{font-size:12px}.play-bars small{font-size:11px}}
</style><div class="app"><div class="report-child"></div><div class="toolbar"><div class="tabs" role="tablist" aria-label="报告类型"><button role="tab" data-mode="day">日报</button><button role="tab" data-mode="week">周报</button><button role="tab" data-mode="month">月报</button></div><button class="date" id="date" aria-label="选择报告日期"></button></div><div class="body" id="content"></div></div><dialog id="picker"><h2>选择报告日期</h2><div id="periods"></div><button class="dialog-close" id="cancel">取消</button></dialog>`;
        root.querySelector('.report-child').remove();
        const content = root.querySelector('#content'), scrollTo = (_, y) => { viewport.scrollTop = y; };
        let mode = 'day', scenario = 'normal', old = { day: false, week: false, month: false }, positions = { day: 0, week: 0, month: 0 };
        const syncTitle = () => {
            if(!host.isConnected)return;
            const title=host.closest('.parent-screen')?.querySelector('.wx-title');
            const name=root.querySelector('.detail-nav h2')?.textContent||'成长报告';
            if(title&&title.textContent!==name){ title.textContent=name;title.title=name; }
        };
        const headerWatch = new MutationObserver(syncTitle);
        headerWatch.observe(content,{childList:true});
        this.previous = () => { const dialog = root.querySelector('dialog[open]'); if (dialog) {
            dialog.close();
            return true;
        } const btn = root.querySelector('#back'); if (!btn)
            return false; btn.click(); return true; };
        function unavailable() { root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === mode)); root.querySelector('#date').innerHTML = datasets[mode].prior + icon('down'); content.innerHTML = empty('该期仅有对比数据', '暂时没有完整报告。', '选择其他日期'); }
        const icons = { leaf: '<path d="M5 20c-4-10 3-17 15-17 0 12-7 19-15 13M5 20l10-10"/>', down: '<path d="m6 9 6 6 6-6"/>', back: '<path d="m15 5-7 7 7 7"/>', book: '<path d="M12 5v16M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2Z"/>', arrow: '<path d="m9 5 7 7-7 7"/>' };
        const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[n] || icons.book}</svg>`;
        const datasets = { day: { date: '11月28日', prior: '11月27日', old: '昨日', now: '当日', scope: '2026/11/28', prevScope: '2026/11/27', subjects: [['数学', 6, 10, 8, 10], ['语文', 4, 5, 4, 5], ['英语', 4, 5, 3, 5]], correction: [2, 4, 3, 4], points: [[10, 20], [10, 14], [12, 16], [10, 14], [12, 16], [14, 20], [15, 20]], labels: ['22', '23', '24', '25', '26', '27', '28'], trend: '近7日正确率', unit: '11月 · 日', insight: '数学上升，英语回落', suggest: '数学首次作答由 6/10 变为 8/10；英语由 4/5 变为 3/5。英语仅有5道题，先查看错题内容，再决定是否需要补练。' }, week: { date: '11/23—11/29', prior: '11/16—11/22', old: '上周', now: '本周', scope: '2026/11/23—11/29', prevScope: '2026/11/16—11/22', subjects: [['数学', 30, 50, 42, 56], ['语文', 20, 25, 24, 30], ['英语', 24, 30, 21, 30]], correction: [6, 12, 12, 16], points: [[59, 65], [60, 70], [74, 105], [87, 116]], labels: ['11/02', '11/09', '11/16', '11/23'], trend: '近4周正确率', unit: '每周起始日', insight: '数学提高15个百分点，英语下降10个百分点', suggest: '本周数学答题正确率为75%，上周为60%；英语由80%降至70%。建议先核对英语两期涉及的内容和错题类型。' }, month: { date: '2026年11月', prior: '2026年10月', old: '上月', now: '本月', scope: '2026/11/01—11/30', prevScope: '2026/10/01—10/31', subjects: [['数学', 112, 160, 156, 200], ['语文', 84, 100, 88, 100], ['英语', 90, 120, 84, 120]], correction: [18, 30, 30, 40], points: [[130, 200], [175, 250], [286, 380], [328, 420]], labels: ['8月', '9月', '10月', '11月'], trend: '近4个月正确率', unit: '自然月', insight: '数学、语文上升，英语下降5个百分点', suggest: '本月数学78%、语文88%、英语70%。先关注英语的具体失分内容；整体正确率还会受各科题量占比变化影响。' } };
        const pct = (a, b) => b ? 100 * a / b : null;
        const fmt = v => v === null ? '—' : Number(v.toFixed(1)).toString();
        const sum = d => d.subjects.reduce((a, s) => a.map((v, i) => v + s[i + 1]), [0, 0, 0, 0]);
        function empty(h, p, b) { return `<section class="empty">${icon('book')}<h2>${h}</h2><p>${p}</p><button class="primary" id="recover">${b}</button></section>`; }
        function table(rows, d) { if(scenario==='missing') return '<table class="result-table"><thead><tr><th>指标</th><th>'+d.now+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[2]+'</td></tr>').join('')+'</tbody></table>'; return `<table class="result-table"><thead><tr><th>指标</th><th>${d.old}</th><th>${d.now}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${scenario === 'missing' ? '—' : r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`; }
        function answerDetail(type) { positions[mode] = viewport.scrollTop; const d = datasets[mode], s = sum(d), r = d.correction; let heading = '答题正确率对比', rows = [], note = '每道题只算第一次独立答题的结果。看过提示再答、订正、自评和还在等老师核对的题都不算。', extra = ''; if (type.startsWith('subject-')) {
            const sub = d.subjects[Number(type.split('-')[1])];
            heading = sub[0] + '结果对比';
            rows = [['答对题数', sub[1] + ' 道', sub[3] + ' 道'], ['计入统计的题数', sub[2] + ' 道', sub[4] + ' 道'], ['正确率', fmt(pct(sub[1], sub[2])) + '%', fmt(pct(sub[3], sub[4])) + '%']];
            extra = '<div class="note">两次做的题难度可能不同，正确率的变化只反映这两次的答题情况。</div>';
        }
        else if (type === 'correction') {
            heading = '订正结果对比';
            rows = [['改对的题数', r[0] + ' 道', r[2] + ' 道'], ['订正过的题数', r[1] + ' 道', r[3] + ' 道'], ['错题改对率', fmt(pct(r[0], r[1])) + '%', fmt(pct(r[2], r[3])) + '%']];
            note = '同一道错题改了几次，也只算一道。看这段时间最后一次订正有没有改对。';
            extra = '<div class="note">这两次订正的题目可能不同。原题改对了，换一道类似的题还要再试试。</div>';
        }
        else if (type === 'volume') {
            heading = '作答题量对比';
            rows = d.subjects.map(x => [x[0], x[2] + ' 道', x[4] + ' 道']).concat([['合计', s[1] + ' 道', s[3] + ' 道']]);
            note = '只统计首次有效作答的不同题目，不把订正和首次作答相加；题量增减不自动表示好坏。';
        }
        else if (type === 'method') {
            heading = '这些数字怎么算？';
            rows = [];
            note = '答题正确率只算第一次独立答题的结果。比如做了 10 道题，第一次答对 8 道，正确率就是 80%。看过提示再答、订正、自评和待核对的题都不算。';
            extra = '<div class="note">错题改对率看订正过的题里有几道改对了。同一道题只算一次，以这段时间最后一次订正的结果为准。</div><div class="note">从 60% 到 75%，就是提高了 15 个百分点。两次统计方法相同、记录齐全时才计算变化。</div><div class="note">课程节数只计播放进度达到 80% 的视频。未达到 80% 的视频也计入播放时长。</div><div class="note">按北京时间统计。日报和前一天比，周报和上一周比，月报和上个月比。</div>';
        }
        else {
            rows = [['答对题数', s[0] + ' 道', s[2] + ' 道'], ['计入统计的题数', s[1] + ' 道', s[3] + ' 道'], ['答题正确率', fmt(pct(s[0], s[1])) + '%', fmt(pct(s[2], s[3])) + '%']];
            extra = '<div class="note">把各科答对的题数加起来，再除以各科计入统计的总题数。做题多的学科对总正确率影响更大。</div>';
        } content.innerHTML = `<div class="detail"><div class="detail-nav"><button class="back" id="back" aria-label="返回报告">${icon('back')}返回</button><h2>数据明细</h2></div><div class="card pad"><h3>${heading}</h3><div class="period-pair">本期：${d.scope}${scenario==='missing'?'':'<br>对比：'+d.prevScope}</div>${rows.length ? table(rows, d) : ''}<p>${note}</p>${extra}</div></div>`; scrollTo(0, 0); }
        root.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { if (mode === b.dataset.mode)
            return; if (!content.querySelector('.detail'))
            positions[mode] = viewport.scrollTop; mode = b.dataset.mode; render(); scrollTo(0, positions[mode]); }));
        function picker() { const d = datasets[mode]; root.querySelector('#periods').innerHTML = [{ label: d.date, value: false }, { label: d.prior, value: true }].map(p => `<button class="dialog-option ${old[mode] === p.value ? 'selected' : ''}" data-old="${p.value}"><span>${p.label}</span><span>${blank() ? '暂无记录' : p.value ? '无完整报告' : '查看报告'}</span></button>`).join(''); root.querySelector('#picker').showModal(); }
        root.querySelector('#date').onclick = picker;
        root.querySelector('#cancel').onclick = () => root.querySelector('#picker').close();
        root.querySelector('#periods').onclick = e => { const b = e.target.closest('[data-old]'); if (!b)
            return; old[mode] = b.dataset.old === 'true'; root.querySelector('#picker').close(); render(); scrollTo(0, 0); };
        content.onclick = e => { const b = e.target.closest('[data-detail]'); if (b) {
            detail(b.dataset.detail);
            return;
        } if (e.target.closest('#back')) {
            render();
            scrollTo(0, positions[mode]);
            return;
        } if (e.target.closest('#recover')) {
            if (old[mode] || scenario === 'empty') {
                picker();
                return;
            }
            scenario = 'normal';

            render();
        } };
        const activities = { day: { homework: [2, 3, 3, 3], courses: [1, 2], reading: [1, 2], ai: [1, 2], days: null, essay: null, readingNames: ['月亮为什么会变样', '植物为什么向着光生长'], homeworkNote: '3 项均按时完成，无待补交', aiTopics: '数学通分、英语句式', readingTrend: [1, 0, 1, 0, 1, 1, 2], homeworkTrend: [[1, 2], [1, 1], [0, 0], [1, 1], [1, 1], [2, 3], [3, 3]], attention: '两天的英语练习各有 5 道题，这次少答对 1 道。可以请孩子选一道错题，讲讲当时怎么想的。' }, week: { homework: [6, 8, 9, 10], courses: [4, 6], reading: [3, 5], ai: [5, 8], days: [4, 7], essay: [80, 84, 1, 1], readingNames: ['自然科学 3 篇', '人文历史 2 篇'], homeworkNote: '10 项中：9 项按时完成，1 项晚交，已全部完成', aiTopics: '数学 5 次 · 英语 3 次', readingTrend: [3, 4, 3, 5], homeworkTrend: [[3, 4], [4, 5], [6, 8], [9, 10]], attention: '两周英语各做了 30 道，答对的题从 24 道变成 21 道。可以和孩子一起看看，有没有几道题错在同一个地方。' }, month: { homework: [20, 28, 24, 30], courses: [12, 18], reading: [10, 16], ai: [20, 26], days: [16, 18], essay: [76, 82, 2, 2], readingNames: ['自然科学 9 篇', '人文历史 7 篇'], homeworkNote: '30 项中：24 项按时完成，4 项晚交，月底仍有 2 项未完成', aiTopics: '数学 16 次 · 英语 10 次', readingTrend: [8, 9, 10, 16], homeworkTrend: [[14, 20], [18, 25], [20, 28], [24, 30]], attention: '截至 11 月底有 2 项作业未完成。先和孩子确认后来有没有补交，再问问哪一项需要帮忙。' } };
        icons.video = '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4Z"/>';
        icons.task = '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 12l3 3 5-6"/>';
        icons.pen = '<path d="m15 4 5 5M3 21l5-1L21 7a2 2 0 0 0-5-5L3 15Z"/>';
        icons.ai = '<path d="m12 3 2 6 6 3-6 2-2 7-3-7-6-2 6-3Z"/>';
        icons.calendar = '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h2M13 14h2"/>';
        let trendMode = 'practice';
        const group = (name, note = '') => `<div class="group-title"><span></span><h2>${name}</h2><small>${note}</small></div>`;
        function auditedChart() { if (scenario === 'sparse')
            return ''; const d = datasets[mode], a = activities[mode]; const controls = `<div class="trend-controls" role="tablist" aria-label="趋势指标"><button role="tab" data-trend="practice" aria-selected="${trendMode === 'practice'}">答题正确率</button><button role="tab" data-trend="homework" aria-selected="${trendMode === 'homework'}">作业按时完成</button><button role="tab" data-trend="reading" aria-selected="${trendMode === 'reading'}">阅读篇数</button></div>`; let inner = ''; if (scenario === 'missing' || scenario === 'incomparable' || (scenario === 'partial' && trendMode === 'reading')) {
            inner = '<div class="source-note">可比较的记录不足，暂时看不到趋势。</div>';
        }
        else {
            let values = trendMode === 'practice' ? d.points.map(v => pct(...v)) : trendMode === 'homework' ? a.homeworkTrend.map(v => pct(...v)) : a.readingTrend;
            const max = trendMode === 'reading' ? Math.max(...values, 1) : 100;
            const n = values.length;
            const coords = values.map((v, i) => v === null ? null : [50 + i * 262 / (n - 1), 155 - v / max * 115]);
            let segments = [], seg = [];
            for (const c of coords) {
                if (c)
                    seg.push(c);
                else if (seg.length)
                    segments.push(seg), seg = [];
            }
            if (seg.length)
                segments.push(seg);
            inner = `<div class="chart-key"><span>${trendMode === 'reading' ? '阅读篇数（篇）' : trendMode === 'practice' ? '正确率（%）' : '按时完成率（%）'}</span><span>${d.unit}</span></div><svg class="chart" viewBox="0 8 340 179" role="img" aria-label="${trendMode}历史趋势">${[0, max / 2, max].map(v => `<line x1="50" x2="312" y1="${155 - v / max * 115}" y2="${155 - v / max * 115}" stroke="#e9e2d8" stroke-dasharray="3 4"/><text x="1" y="${159 - v / max * 115}">${fmt(v)}</text>`).join('')}${segments.map(seg => `<polygon fill="#fff2df" points="${seg[0][0]},155 ${seg.map(p=>p.join(',')).join(' ')} ${seg[seg.length-1][0]},155"/><polyline points="${seg.map(p => p.join(',')).join(' ')}" fill="none" stroke="#ff9344" stroke-width="2.4"/>`).join('')}${coords.map((p, i) => p ? `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#ff9344" stroke="#fff" stroke-width="1.5"/><text class="value" text-anchor="middle" x="${p[0]}" y="${p[1] - 12}">${fmt(values[i])}</text><text text-anchor="middle" x="${p[0]}" y="177">${d.labels[i]}</text>` : `<text text-anchor="middle" x="${50 + i * 262 / (n - 1)}" y="148">—</text><text text-anchor="middle" x="${50 + i * 262 / (n - 1)}" y="177">${d.labels[i]}</text>`).join('')}</svg><div class="chart-foot">${trendMode === 'reading' ? '同一篇文章在同一时段内只算一次。' : trendMode === 'homework' ? '没有作业到期时，图上留空。' : '每道题只算第一次独立答题的结果。'}</div>`;
         } return `<section class="learning-card chart-box"><div class="trend-heading"><h2>${mode === 'day' ? '近7日变化' : mode === 'week' ? '近4周变化' : '近4个月变化'}</h2>${controls}</div><div id="trend-body">${inner}</div></section>`; }
        // 演示值按日、自然周、自然月分别提供，不用节数推算时长。
        const courseHistory = {
            day:   { counts:[1,2,1,0,1,1,2], minutes:[24,35,22,12,21,28,42] },
            week:  { counts:[3,5,4,6], minutes:[113,162,154,186] },
            month: { counts:[12,15,12,18], minutes:[451,586,539,756] }
        };
        function videoMinutes(value) {
            if (value==null) return '暂缺';
            return value>0 && value<1 ? '不足1' : Math.floor(value);
        }
        function durationText(minutes) {
            if (minutes==null) return '暂缺';
            if (minutes>0 && minutes<1) return '不足1分钟';
            const h=Math.floor(minutes/60), m=Math.floor(minutes%60);
            return (h?h+'小时':'')+(m||!h?m+'分钟':'');
        }
        function courseNote(a) {
            const n=a.courses[1];
            return n==null?'达标节数暂缺':n===0?'还没有视频播放到 80%':n+' 节视频播放进度达到 80%';
        }
        function courseTrend(a,d) {
            if(scenario==='missing') return '';
            const chart=(label,values,unit)=>{
                const max=Math.max(1,...values.filter(Number.isFinite));
                return `<section class="reportPanel"><div class="growth-title"><h2>${label}（${unit}）</h2><small>${d.unit}</small></div><div class="play-bars">${values.map((v,i)=>`<div>${v==null?'—':v}<i style="height:${v==null?0:v*64/max}px"></i><small>${d.labels[i]}</small></div>`).join('')}</div></section>`;
            };
            const period=mode==='day'?'近7天':mode==='week'?'近4周':'近4个月';
            return chart(period+'播放时长',a.playHistory.minutes,'分钟')+chart(period+'达 80% 的视频',a.playHistory.counts,'节');
        }
        function courseCard(a) {
            const [prev,now]=a.playMinutes;
            const title=now==null?'播放时长暂缺':'视频播放 '+videoMinutes(now)+' 分钟';
            let note='';
            if (scenario!=='missing' && mode!=='day' && now!=null && prev!=null) {
                const diff=now-prev;
                note=diff?'比'+datasets[mode].old+(diff>0?'多':'少')+'播放 '+videoMinutes(Math.abs(diff))+' 分钟':'与'+datasets[mode].old+'持平';
            }
            return `<button class="discovery" data-detail="courses"><span class="caption">${({day:'当日发现',week:'本周变化',month:'月度轨迹'})[mode]}${icon('arrow')}</span><strong>${title}</strong><span class="finding">${note}</span></button>`;
        }

        function activityDetail(type) { if (!['homework', 'essay', 'courses', 'reading', 'ai', 'days'].includes(type)) {
            answerDetail(type);
            return;
        } positions[mode] = viewport.scrollTop; const d = datasets[mode], a = activities[mode]; let titleText = '', rows = [], note = '', extra = ''; if (type === 'homework') {
            titleText = '作业按时完成对比';
            rows = [['按时完成', a.homework[0] + ' 项', a.homework[2] + ' 项'], ['应完成', a.homework[1] + ' 项', a.homework[3] + ' 项'], ['按时完成率', fmt(pct(a.homework[0], a.homework[1])) + '%', fmt(pct(a.homework[2], a.homework[3])) + '%']];
            note = '作业算在哪一天，看老师规定的截止日期。截止前完成才算按时，老师撤回的作业不计入总数。' + (scenario === 'normal' || scenario === 'partial' ? '每格代表一项作业。上期斜纹只表示没按时完成，无法判断后来是否补交。' : '');
            extra = a.homeworkNote;
        }
        else if (type === 'essay') {
            titleText = '作文 AI 批改结果';
            const r = a.essay;
            rows = [['已批改篇数', r[2] + ' 篇', r[3] + ' 篇'], [mode === 'month' ? 'AI批改均分' : 'AI批改分', r[0] + ' /100', r[1] + ' /100']];
            note = 'AI 用同一套标准给作文打分。作文的题材和难度不同，分数变化不能直接说明写作水平变了。';
            extra = mode === 'day' ? '11/26《难忘的一天》84分。' : scenario === 'missing' ? (mode === 'month' ? '本月2篇：80、84分，均分82。' : '本周11/26《难忘的一天》84分。') : (mode === 'month' ? '上月2篇：74、78分，均分76；本月2篇：80、84分，均分82。' : '上周11/19《校园一角》80分；本周11/26《难忘的一天》84分。');
        }
        else if (type === 'courses') {
            titleText = '课程视频观看记录';
            const count = v=>v==null?'暂缺':v+' 节';
            rows = [['进度达 80%', ...a.courses.map(count)],['播放时长', ...a.playMinutes.map(v=>durationText(v))]];
            note = '播放进度达到 80% 的视频计入节数。播放时长包括未达到 80% 的视频。';
            extra = a.courses[1]===0 ? courseNote(a)+'。' : '';
            if (scenario!=='missing' && a.playMinutes.every(Number.isFinite)) {
                const diff=a.playMinutes[1]-a.playMinutes[0];
                extra += diff?'比'+d.old+(diff>0?'多':'少')+'播放 '+durationText(Math.abs(diff))+'。':'播放时长与'+d.old+'相同。';
            }
        }
        else if (type === 'reading') {
            titleText = '读了哪些文章';
            if (scenario === 'partial') {
                rows = [['阅读记录', '未同步', '未同步']];
                note = '阅读记录还没同步，暂时看不到篇数和变化。';
            }
            else {
                rows = [['阅读篇数', a.reading[0] + ' 篇', a.reading[1] + ' 篇']];
                note = '同一篇文章的同一版本，读几次都只算一篇。月报会把各周重复读的文章合并，所以篇数可能比几周相加更少。';
                extra = a.readingNames.join('；');
            }
        }
        else if (type === 'ai') {
            titleText = '1对1讲题记录';
            rows = [['收到 AI 解答', a.ai[0] + ' 次', a.ai[1] + ' 次']];
            note = '一次解题会话收到有效解答记一次。会话内追问、重复提交、未收到回复和闲聊都不算。';
            extra = a.aiTopics;
        }
        else {
            titleText = '有学习记录的天数';
            rows = [['有学习记录', a.days[0] + ' 天', a.days[1] + ' 天']];
            note = '同一天有多次学习记录也只算一天。只打开应用不算，线下学习也不会显示在这里。';
            extra = scenario === 'missing' ? '' : mode === 'month' ? '上月共31天，本月共30天。' : '两期均为完整7天。';
        } content.innerHTML = `<div class="detail"><div class="detail-nav"><button class="back" id="back" aria-label="返回报告">${icon('back')}返回</button><h2>数据明细</h2></div><div class="card pad"><h3>${titleText}</h3><div class="period-pair">本期：${d.scope}${scenario==='missing'?'':'<br>对比：'+d.prevScope}</div>${table(rows, d)}${extra ? '<p>' + extra + '</p>' : ''}<div class="note">${note}</div></div></div>`; scrollTo(0, 0); }
        ;
        content.addEventListener('click', e => { const b = e.target.closest('[data-trend]'); if (!b || trendMode === b.dataset.trend)
            return; const y = viewport.scrollTop; trendMode = b.dataset.trend; render(); scrollTo(0, y); });
        const trendSelections = { day: 'practice', week: 'practice', month: 'practice' };
        root.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== mode) {
            trendSelections[mode] = trendMode;
            trendMode = trendSelections[b.dataset.mode];
        } }, true);
        function multiChart() { return auditedChart().replace('data-trend="practice"', 'aria-label="答题正确率" data-trend="practice"').replace('>答题正确率</button>', '>答题</button>').replace('data-trend="homework"', 'aria-label="作业按时完成率" data-trend="homework"').replace('>作业按时完成</button>', '>作业</button>').replace('data-trend="reading"', 'aria-label="阅读篇数" data-trend="reading"').replace('>阅读篇数</button>', '>阅读</button>'); }
        ;
        const variants = ['day', 'week', 'month'];
        const baseReports = structuredClone(datasets), baseActs = structuredClone(activities);
        let currentSample = 0;
        function resetStory(sample, options = {}) {
            currentSample = sample;
            scenario = [2,9,10,11].includes(sample) ? 'missing' : 'normal';
            for (const key of variants) {
                datasets[key] = structuredClone(baseReports[key]);
                activities[key] = structuredClone(baseActs[key]);
                old[key] = false;
                positions[key] = 0;
                trendSelections[key] = 'practice';
            }
            trendMode = 'practice';
            for(const k of variants) {
                const a=activities[k], h=structuredClone(courseHistory[k]);
                h.counts.splice(-2,2,...a.courses);
                if(sample===14 && k==='month') h.counts=[8,10,12,18];
                if(sample===12) {
                    h.counts.fill(0);
                    h.minutes[h.minutes.length-1]=({day:30,week:92,month:236})[k];
                }
                if(sample===13) h.minutes[h.minutes.length-1]=null;
                a.playHistory=h;
                a.courses=h.counts.slice(-2);
                a.playMinutes=h.minutes.slice(-2);
            }
            const day = activities.day, week = activities.week, month = activities.month;
            day.tasks = ['数学练习', '语文朗读', '英语听写'];
            day.left = 0;
            week.left = 0;
            month.left = 2;
            if (options.late ?? (sample === 1)) {
                day.homework[2] = 2;
                day.left = 1;
                day.homeworkTrend[6] = [2, 3];
                day.homeworkNote = '2 项按时完成，英语听写在当天结束时还未提交。';
                week.homework[2] = 8;
                week.left = 1;
                week.homeworkTrend[3] = [8, 10];
                week.homeworkNote = '8 项按时完成，1 项晚交，另 1 项截至周末还未完成。';
                month.homework[2] = 23;
                month.left = 3;
                month.homeworkTrend[3] = [23, 30];
                month.homeworkNote = '23 项按时完成，4 项晚交，3 项截至月底仍未完成。';
            }
            const fixed = options.fixed ?? (sample === 1 ? 9 : 12), books = options.books ?? (sample === 1 ? 10 : 16);
            datasets.week.correction = [6, 12, fixed, 16];
            datasets.month.correction[2] = 18 + fixed;
            month.reading = [10, books];
            month.readingTrend = [8, 9, 10, books];
            month.readingNames = ['自然科学 ' + Math.ceil(books * .55) + ' 篇', '人文历史 ' + (books - Math.ceil(books * .55)) + ' 篇'];
            if (sample === 2) {
                day.homeworkNote = '三项作业都按时完成了。';
            }
            if (sample === 4) manyData();
            if (sample === 11) { day.essay = [null,84,0,1]; day.date='11月26日';day.scope='2026/11/26';day.prior='11月25日'; }
            if (sample === 8) { month.readingTrend=[12,18,10,books]; datasets.month.points[1]=[120,250]; }
            for (const k of variants) {
                const total = sum(datasets[k]), a = activities[k];
                datasets[k].points.splice(-2,2,total.slice(0,2),total.slice(2));
                a.readingTrend.splice(-2,2,...a.reading);
                a.homeworkTrend.splice(-2,2,a.homework.slice(0,2),a.homework.slice(2));
            }
            root.querySelector('#picker').close();
            scrollTo(0, 0);
        }
        const rising = arr => arr.length === 4 && arr.every((x, j) => Number.isFinite(x) && (!j || x > arr[j - 1]));

        function chooseFocus(k) {
            const d = datasets[k], r = d.correction;
            const missing = scenario === 'missing';
            if (k === 'day') {
                const match = stats(d).filter(x => !missing && x.n === x.m && x.m >= 5 && x.c !== x.p)
                    .sort((a,b) => Math.abs(b.c-b.p)-Math.abs(a.c-a.p))[0];
                if (!match) return ['correction'];
                return ['subject-'+match.id, match.name+(match.c>match.p?'多':'少')+'答对了 '+Math.abs(match.c-match.p)+' 道题'];
            }
            if (k === 'week') {
                const candidates = [['correction',...r], ...d.subjects.map((x,i)=>['subject-'+i,...x.slice(1)])];
                const top = candidates.filter(([,p,n,c,m])=>!missing && Math.min(n,m)>=10)
                    .map(([key,p,n,c,m])=>({key,change:Math.abs(pct(c,m)-pct(p,n))}))
                    .sort((a,b)=>b.change-a.change)[0];
                return [top && top.change>=5 ? top.key : 'correction'];
            }
            if (!missing && !rising(activities[k].readingTrend) && rising(d.points.map(pair=>pct(...pair)))) return ['overall'];
            return ['reading'];
        }
        function resultDetail(type) { activityDetail(type); if (type === 'essay' && mode === 'month') {
            const p = content.querySelector('.detail .note');
            p.insertAdjacentHTML('beforebegin', '<p>11 月 19 日《校园一角》 · 80 分<br>11 月 26 日《难忘的一天》 · 84 分</p>');
        } if (type === 'homework') {
            const p = content.querySelector('.detail .note');
            if (p)
                p.textContent = '作业按截止日期统计。截止前完成才算按时，晚交和未完成分开统计。';
            if (mode === 'day') {
                const a = activities.day;
                p.insertAdjacentHTML('beforebegin', a.tasks.map((t, i) => '<p>' + t + ' · ' + (i >= a.tasks.length - a.left ? '截至当天未提交' : '按时完成') + '</p>').join(''));
            }
        } }
        ;
        function lead(d,a,key,title) {
            const missing = scenario === 'missing';
            const tag = {day:'当日发现',week:'本周变化',month:'月度轨迹'}[mode];
            let heading = title, amount = '', note = '', chart = '';
            if (mode === 'month') {
                const reading = key === 'reading';
                const series = reading ? a.readingTrend : d.points.map(x => pct(...x));
                const increasing = !missing && rising(series);
                const unit = reading ? '篇' : '%';
                const value = reading ? a.reading[1] : pct(...sum(d).slice(2));
                heading = increasing ? (reading ? '阅读篇数连续 3 个月增加' : '答题正确率连续 3 个月上升') : '本月阅读';
                amount = `${fmt(value)} <small>${unit}</small>`;
                note = increasing ? (reading ? `比上月多读 ${series[3]-series[2]} 篇` : `上月 ${fmt(series[2])}%`) : '查看阅读记录';
                if (increasing) {
                    const peak = reading ? Math.max(1,...series) : 100;
                    chart = '<div class="growth-months">'+series.map((v,i)=>`<div>${fmt(v)}${reading?'':'%'}<i style="height:${v/peak*59}px"></i>${d.labels[i]}</div>`).join('')+'</div>';
                }
            } else {
                const fix = key === 'correction', day = mode === 'day';
                const [name,p,n,c,m] = fix ? ['错题',...d.correction] : d.subjects[Number(key.split('-')[1])];
                const rate = pct(c,m), prior = missing ? null : pct(p,n);
                const diff = prior == null ? null : rate-prior;
                const compare = !day && diff != null && Math.min(m,n)>=10 && Math.abs(diff)>=5;
                if (compare) {
                    heading = (fix?'错题改对率':name+'答题正确率')+(diff>0?'提高了':'下降了');
                    amount = `${fmt(Math.abs(diff))} <small>个百分点</small>`;
                    note = `${d.old} ${fmt(prior)}% → ${d.now} ${fmt(rate)}%`;
                } else {
                    heading = fix ? `${d.now}订正了 ${m} 道错题` : title;
                    amount = `${fix?'改对 ':''}${c} <small>/ ${m} 道</small>`;
                    note = fix ? (m===c?'全部改对':`还有 ${m-c} 道没改对`) : `昨日答对 ${p} 道，共 ${n} 道`;
                }
                chart = `<div class="growth-ring" style="--rate:${rate}%"><div><b>${fmt(rate)}%</b>${compare?`${c} / ${m} 道`:fix?'改对率':name+'正确率'}</div></div>`;
            }
            return `<button class="discovery growth-hero" data-detail="${key}"><div><span>${tag}${missing?' · 暂无上期记录':''} ›</span><b>${heading}</b><div class="growth-amount">${amount}</div><em>${note}</em></div>${chart}</button>`;
        }
        function quickStats(d,a) {
            const items = [['volume','pen','练习',sum(d)[3],'道'],['reading','book','阅读',a.reading[1],'篇'],['courses','video','视频学习',a.playMinutes[1]==null && a.courses[1]==null?null:videoMinutes(a.playMinutes[1]),a.playMinutes[1]==null?'':'分钟'],['ai','ai','1对1讲题',a.ai[1],'次']];
            return '<section class="growth-quick">'+items.filter(x=>x[3]!=null).map(([id,ico,name,n,u])=>`<button data-detail="${id}"><span><i>${icon(ico)}</i>${name}</span><b>${n}<small>${u}</small></b></button>`).join('')+'</section>';
        }
        function reportPanel(name,body,extra='') {
            return `<section class="reportPanel"><div class="growth-title"><h2>${name}</h2>${extra}</div>${body}</section>`;
        }
        function subjects(d) {
            const list = stats(d).filter(x=>x.m>0);
            const compare = mode!=='day' && scenario!=='missing';
            let keep=list;
            if (list.length>3) {
                const ranked=list.filter(x=>x.enough).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)||b.m-a.m);
                keep=[ranked.find(x=>x.change>0),ranked.find(x=>x.change<0)].filter(Boolean);
                for (const x of [...ranked,...list]) if(keep.length<3&&!keep.includes(x)) keep.push(x);
                keep.sort((a,b)=>a.id-b.id);
            }
            const more=list.length>3?`<button class="allSubjects" data-detail="allSubjects">全部 ${list.length} 科 ›</button>`:`<small>${compare?'与'+d.old+'相比':'答对 / 总题数'}</small>`;
            return reportPanel('各学科答题正确率',keep.map(x=>{
                const rate=pct(x.c,x.m), change=compare && x.enough;
                const text=change?(x.change?(x.change>0?'↑ ':'↓ ')+Math.abs(x.change)+' 个百分点':'持平'):`${x.c} / ${x.m} 道`;
                return `<button class="growth-subject" data-detail="subject-${x.id}"><b>${x.name}</b><i><u style="width:${rate}%"></u></i><strong>${fmt(rate)}%</strong><span class="${change&&x.change?(x.change>0?'growth-up':'growth-down'):''}">${text}</span></button>`;
            }).join(''),more);
        }
        function reportStory(a) {
            if (mode==='day') return reportPanel('今天读了什么',a.readingNames.map(t=>`<button class="growth-book" data-detail="reading">${icon('book')}${t}<small>自然科学 ›</small></button>`).join(''));
            if (mode==='week') return '';
            const essay=reportPanel('作文批改','<button class="growth-essay" data-detail="essay"><span>校园一角 <b>80 / 100 分</b></span><span>难忘的一天 <b>84 / 100 分</b></span></button>','<small>AI 批改 ›</small>');
            if(currentSample!==4) return essay;
            const rows=articles('month'),colors=['#ff994d','#f38277','#43b7a1','#f7b025'];
            const counts=readingGroups.map((_,i)=>rows.filter(x=>x[1]===i).length);
            let offset=0;
            const stops=counts.map((v,i)=>colors[i]+' '+offset+'% '+(offset+=v/rows.length*100)+'%').join(',');
            return reportPanel('阅读主题分布',`<button data-detail="reading" class="growth-mix"><span style="background:conic-gradient(${stops})"><b>${counts.filter(Boolean).length} 类主题</b></span><div>${readingGroups.map((g,i)=>`<div><i style="background:${colors[i]}"></i>${g}<b>${counts[i]} 篇</b></div>`).join('')}</div></button>`,'<small>查看全部 ›</small>')+essay;
        }
        function overviewBlock(d,a,key) {
            const miss=scenario==='missing',h=a.homework;
            const rows=[];
            const row=(id,title,p,c,extra='')=>{
                if(id!==key) rows.push(`<button class="growth-row" data-detail="${id}"><span>${title}</span><small>${miss?'':p}</small><b>${c} ›</b>${extra?`<em>${extra}</em>`:''}</button>`);
            };
            for(const [id,title,[p,n,c,m]] of [['overall','各科总正确率',sum(d)],['correction','错题改对率',d.correction]]) {
                if(m>0) row(id,title,n?fmt(pct(p,n))+'%':'—',fmt(pct(c,m))+'%');
            }
            if(a.days)row('days','学习天数',a.days[0]+' 天',a.days[1]+' 天');
            if(mode==='week'&&a.essay)row('essay','作文 AI 评分',a.essay[0]+' 分',a.essay[1]+' 分');
            if(h[3])row('homework','作业按时完成',h[0]+'/'+h[1]+' 项',h[2]+'/'+h[3]+' 项',a.left||h[2]!==h[3]?a.homeworkNote:'');
            return reportPanel('学习概览',rows.join(''),`<small>${miss?'仅本期':d.old+' → '+d.now}</small>`);
        }

        function talk(key) {
            const phrase = mode === 'day' ? '“月亮每天看起来都不一样，你读到的原因是什么？”' : mode === 'week' ? '“这周哪一道错题，你现在能讲给我听了？”' : key === 'reading' ? '“这个月读过的文章里，你最想推荐哪一篇？”' : '“有没有哪种题，以前觉得难，现在能自己讲清楚了？”';
            const act = mode === 'day' ? '先听孩子说，再一起翻到文章里解释原因的那一段。' : mode === 'week' ? '让孩子选一道改对的题，讲讲上次错在哪一步。' : key === 'reading' ? '下个月每周留几分钟，轮流分享一件从书里读到的新鲜事。' : '挑一道旧题，让孩子先说思路，再动笔。';
            return '<section class="conversation"><b>' + ({ day: '今晚聊一聊', week: '周末一起试试', month: '下个月的小计划' })[mode] + '</b><p>' + phrase + '</p><small>' + act + '</small></section>';
        }
        let previewBlank = false;
        const blank = () => previewBlank || host.hasAttribute('no-records') || currentSample === 5 || (currentSample === 7 && mode === 'day');
        this.previewEmpty = () => {
            previewBlank = true;
            root.querySelector('#picker').close();
            render(); scrollTo(0,0);
            return () => { previewBlank = false; render(); };
        };
        function renderLimited() {
            const d = datasets[mode];
            root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === mode));
            root.querySelector('#date').innerHTML = (old[mode] ? d.prior : d.date) + icon('down');
            if (!blank() && [9,12,14].includes(currentSample)) {
                content.innerHTML=courseCard(activities[mode]);
                return;
            }
            if (!blank() && [10,11].includes(currentSample)) {
                const a=activities[mode];
                const [id,label,value,note]={
                    10:['ai','1对1讲题','收到 '+a.ai[1]+' 次解答',a.aiTopics],
                    11:['essay','作文批改','批改了 '+(a.essay?.[3]||0)+' 篇作文','查看每篇分数']
                }[currentSample];
                content.innerHTML='<button class="discovery" data-detail="'+id+'"><span class="caption">'+label+icon('arrow')+'</span><strong>'+value+'</strong><span class="finding">'+note+'</span></button>';
                return;
            }
            const rows = blank() ? [] : articles(mode);
            if (!rows.length) {
                content.innerHTML = '<section class="empty record-empty" role="status">' + icon('book') + '<strong>暂无学习记录</strong></section>';
                return;
            }
            const label = {day:'当天',week:'本周',month:'本月'}[mode];
            const titles = rows.slice(0,2).map(row=>'《'+row[2]+'》').join('、');
            content.innerHTML = '<button class="discovery '+mode+'" data-detail="reading"><span class="caption"><span>阅读记录</span>'+icon('arrow')+'</span><strong>'+label+'读了 '+rows.length+' 篇文章</strong><span class="finding">'+titles+(rows.length>2?'等':'')+'</span></button>';
        }
        function render() {
            if (blank() || (!old[mode] && [6,7,9,10,11,12,14].includes(currentSample))) return renderLimited();
            if (old[mode])
                return unavailable();
            const d = datasets[mode], a = activities[mode], [key, title] = chooseFocus(mode), no = scenario === 'missing';
            root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === mode));
            root.querySelector('#date').innerHTML = d.date + icon('down');
            const intro = lead(d,a,key,title), sub = subjects(d), story = reportStory(a), summary = overviewBlock(d,a,key);
            const trend = no || mode === 'day' ? '' : multiChart();
            const sections = mode === 'day' ? sub+story : mode === 'week' ? trend+sub : story+sub+trend;
            content.innerHTML = intro + quickStats(d,a) + sections + summary + talk(key) + '<button class="timeline-link">学习轨迹 <small>全部可查记录 ›</small></button><footer class="coverage"><button data-detail="method">这些数字怎么算？</button></footer>';
            if (!no && mode !== 'day') {
                const v = trendMode === 'practice' ? d.points.map(x => pct(...x)) : trendMode === 'reading' ? a.readingTrend : a.homeworkTrend.map(x => pct(...x));
                const unit = trendMode === 'reading' ? ' 篇' : '%', up = v[3] > v[2], back = v[3] < v[0];
                const note = !v.every(Number.isFinite) ? '部分时段无记录。' : v[3] === v[2] ? '最近两期持平。' : up && back ? '比上一期回升，但仍低于第一期。' : v.every((x, i) => !i || x > v[i - 1]) ? '连续三次增加。' : up ? '最近一期有所回升。' : '最近一期有所下降。';
                content.querySelector('.chart-foot').textContent = note + (trendMode === 'practice' ? '各期题目和难度可能不同。' : trendMode === 'reading' ? '同一篇文章在同一时段只算一次。' : '按作业截止日期统计。');
            }
            if (mode === 'month' && !no && (key !== 'reading' || rising(a.readingTrend))) {
                const duplicate = key === 'reading' ? 'reading' : 'practice';
                content.querySelector('[data-trend="' + duplicate + '"]')?.remove();
            }
        }
        ;
        function setupSample(sample, options = {}) {
            resetStory(sample, options);
            trendSelections.month = chooseFocus('month')[0] === 'overall' ? 'reading' : 'practice';
            trendSelections.week = 'practice';
            trendMode = trendSelections[mode];
            render();
        }
        ;
        function reportDetail(type) {
            resultDetail(type);
            if (type==='courses') {
                content.querySelector('.detail').classList.add('course-details');
                content.querySelector('.detail').insertAdjacentHTML('beforeend',courseTrend(activities[mode],datasets[mode]));
                return;
            }
            const chosen = chooseFocus(mode)[0];
            if (scenario !== 'missing' && (mode === 'day' || (mode === 'month' && chosen === type)) && ['overall', 'reading', 'homework'].includes(type)) {
                const oldTrend = trendMode;
                trendMode = ({ overall: 'practice', reading: 'reading', homework: 'homework' })[type];
                const el = document.createElement('div');
                el.innerHTML = multiChart();
                el.querySelector('.trend-controls').remove();
                content.querySelector('.detail').append(...el.children);
                trendMode = oldTrend;
            }
        }
        ;
        const readingGroups = ['自然科学', '文学故事', '历史文化', '生活百科'];
        const library = [
            [30, 1, '风从海上来'], [29, 2, '古人怎样计时'], [28, 0, '月亮为什么会变样'], [28, 0, '植物为什么向着光生长'], [27, 1, '雨后的车站'], [26, 3, '认识食品包装上的营养成分表'], [25, 0, '鲸鱼睡觉时也要呼吸吗'], [24, 2, '一张纸的旅行'], [23, 1, '奶奶的菜园'], [23, 0, '候鸟怎样找到回家的路'],
            [22, 2, '从驿站到邮局'], [21, 1, '桥那头的小书店'], [20, 0, '彩虹为什么是弯的'], [19, 3, '怎样读懂一张地图'], [18, 0, '树木的年轮'], [17, 1, '一枚小小的邮票'], [16, 2, '故宫里的屋脊兽'], [15, 3, '衣服上的洗涤符号'], [13, 0, '闪电和雷声谁先到'], [12, 1, '老街上的猫'], [11, 2, '丝绸之路上的商队'], [10, 0, '冰为什么浮在水面上'], [8, 1, '山谷里的回声'], [6, 0, '星星为什么会眨眼'], [4, 3, '厨房里的小窍门'], [2, 0, '海底的光从哪里来']
        ];
        function articles(k) { return library.filter(([day]) => currentSample !== 7 || day !== 28).filter(([day]) => k === 'month' || (k === 'day' ? day === 28 : day >= 23 && day <= 29)); }
        function manyData() {
            const add = [['物理', 12, 20, 15, 20], ['生物', 16, 20, 15, 20], ['历史', 14, 20, 15, 20], ['地理', 13, 20, 13, 20], ['道德与法治', 1, 2, 3, 3]];
            datasets.week.subjects.push(...add);
            datasets.month.subjects.push(['物理', 44, 80, 60, 80], ['生物', 65, 80, 64, 80], ['历史', 52, 80, 58, 80], ['地理', 46, 80, 46, 80], ['道德与法治', 1, 2, 3, 3]);
            for (const k of ['week', 'month']) {
                const a = activities[k], rows = articles(k);
                a.reading[1] = rows.length;
                a.readingTrend[3] = rows.length;
                a.readingNames = readingGroups.map((g, i) => g + ' ' + rows.filter(x => x[1] === i).length + ' 篇');
            }
            activities.month.reading = [18, 26];
            activities.month.readingTrend = [12, 15, 18, 26];
            activities.week.reading = [7, articles('week').length];
            activities.week.readingTrend = [5, 6, 7, activities.week.reading[1]];
            activities.day.readingTrend = [1, 2, 1, 1, 1, 1, 2];
        }
        function stats(d) { return d.subjects.map(([name, p, n, c, m], id) => ({ id, name, p, n, c, m, enough: Math.min(n, m) >= 10, change: +(pct(c, m) - pct(p, n)).toFixed(1) })); }
        const filters = {};
        function showArchive(reading) {
            const d = datasets[mode], scope = mode + (reading ? 'R' : 'S'), rows = articles(mode), list = stats(d);
            const filter = filters[scope] ??= { cat: '全部', q: '', size: 8, sort: '原顺序' };
            const total = reading ? rows.length : list.length, kind = reading ? '阅读记录' : '各学科答题正确率';
            content.innerHTML = `<div class="detail archive"><div class="detail-nav"><button class="back" id="back">${icon('back')}返回</button><h2>${kind}</h2></div><div class="archiveTop"><small>${d.scope}</small><h3>${reading ? '阅读 ' + total + ' 篇文章' : '共 ' + total + ' 个学科'}</h3>${reading ? `<p>${[6,7].includes(currentSample) ? '' : d.old+' '+activities[mode].reading[0]+' 篇，这次多读 '+(total - activities[mode].reading[0])+' 篇。'}同一篇只算一次。</p><div class="mix">${readingGroups.map((g, i) => '<i style="flex:' + rows.filter(x => x[1] === i).length + '"></i>').join('')}</div><input type="search" placeholder="搜索文章标题" aria-label="搜索文章标题"><div class="categories"></div>` : `<p>每题只看第一次独立答题。任一期不足 10 道，不参与涨跌排序。</p><select aria-label="学科排序"><option>原顺序</option><option>变化从大到小</option><option>本期题量从多到少</option></select>`}</div><div class="matches"></div></div>`;
            const area = content.querySelector('.matches');
            function draw() {
                if (reading) {
                    const found = rows.filter(([date, i, name]) => (filter.cat === '全部' || filter.cat === readingGroups[i]) && name.includes(filter.q.trim()));
                    content.querySelector('.categories').innerHTML = ['全部', ...readingGroups].map((g, i) => '<button data-cat="' + g + '" aria-pressed="' + (filter.cat === g) + '">' + g + ' ' + (i === 0 ? total : rows.filter(x => x[1] === i - 1).length) + '</button>').join('');
                    area.innerHTML = '<div class="matchHead">找到 ' + found.length + ' 篇 · 最近阅读在前</div>' + found.slice(0, filter.size).map(([date, i, name]) => '<div class="article"><i class="dot' + i + '"></i><div><b>' + name + '</b><small>' + readingGroups[i] + ' · 11 月 ' + date + ' 日</small></div></div>').join('') + (found.length > filter.size ? '<button id="moreBooks">再看 ' + Math.min(8, found.length - filter.size) + ' 篇</button>' : !found.length ? '<button id="clearBooks">没有匹配的文章，清除筛选</button>' : '');
                }
                else {
                    const ordered = [...list];
                    if (filter.sort === '变化从大到小')
                        ordered.sort((a, b) => b.enough - a.enough || Math.abs(b.change) - Math.abs(a.change));
                    if (filter.sort === '本期题量从多到少')
                        ordered.sort((a, b) => b.m - a.m);
                    area.innerHTML = '<div class="matchHead">' + d.old + ' → ' + d.now + ' · 答对题数 / 总题数</div>' + ordered.map(t => `<button class="courseRow" data-open="${t.id}"><span><b>${t.name}</b><small>${t.p}/${t.n} → ${t.c}/${t.m}</small></span><em class="${!t.enough || !t.change ? 'plain' : t.change < 0 ? 'down' : ''}">${!t.enough ? '题量较少' : !t.change ? '持平' : (t.change > 0 ? '+' : '') + t.change + ' 个百分点'}</em>${icon('arrow')}</button>`).join('');
                }
            }
            const input = content.querySelector('input'), select = content.querySelector('select');
            if (input) {
                input.value = filter.q;
                input.oninput = () => { filter.q = input.value; filter.size = 8; draw(); };
            }
            if (select) {
                select.value = filter.sort;
                select.onchange = () => { filter.sort = select.value; draw(); };
            }
            content.querySelector('.archive').onclick = e => {
                const b = e.target.closest('button');
                if (!b || b.id === 'back')
                    return;
                if (b.dataset.cat) {
                    filter.cat = b.dataset.cat;
                    filter.size = 8;
                }
                else if (b.id === 'moreBooks')
                    filter.size += 8;
                else if (b.id === 'clearBooks') {
                    input.value = filter.q = '';
                    filter.cat = '全部';
                    filter.size = 8;
                }
                else if (b.dataset.open !== undefined) {
                    e.stopPropagation();
                    const y = viewport.scrollTop, root = positions[mode];
                    reportDetail('subject-' + b.dataset.open);
                    positions[mode] = root;
                    content.querySelector('#back').onclick = event => { event.stopPropagation(); showArchive(false); scrollTo(0, y); };
                    return;
                }
                draw();
            };
            draw();
            scrollTo(0, 0);
        }
        function detail(type) {
            if (type === 'allSubjects' || (type === 'reading' && ([6,7].includes(currentSample) || (currentSample === 4 && mode !== 'day')))) {
                positions[mode] = viewport.scrollTop;
                showArchive(type === 'reading');
                return;
            }
            reportDetail(type);
        }
        ;
        this.mountReview = () => {
            const dock = document.getElementById('dw-state');
            if (host.hasAttribute('no-records') || !dock || !this.isConnected || this.review?.isConnected) return;
            const controls = document.createElement('div');
            controls.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px;font-size:13px';
            controls.innerHTML='<label>成长报告 · 模拟数据 <select aria-label="成长报告样例"><option value="4">8 科与 26 篇阅读</option><option value="0">日常学习</option><option value="1">另一组记录</option><option value="2">缺少上期</option><option value="8">月度中途回落</option><option value="9">仅有课程，缺上期</option><option value="14">课程跨期对比</option><option value="12">有播放，未到 80%</option><option value="13">课程时长暂缺</option><option value="10">仅有1对1讲题</option><option value="11">仅有作文批改</option><option value="5">三报均无记录</option><option value="6">仅有阅读记录</option><option value="7">日报无记录，周月有阅读</option></select></label>';
            const selector = controls.querySelector('select');
            selector.value=String(currentSample);
            selector.onchange=()=>{for (const k of Object.keys(filters)) delete filters[k];setupSample(Number(selector.value));};
            dock.append(controls);
            this.review=controls;
        };
        content.addEventListener('click',event=>{
            if(event.target.closest('.timeline-link'))window.guardianLearning?.openTimeline({mode,sample:currentSample,trend:trendMode,scroll:viewport.scrollTop});
        });
        const resume=window.guardianLearning?.takeGrowthOrigin?.();
        if(resume && !host.hasAttribute('no-records'))mode=resume.mode;
        setupSample(host.hasAttribute('no-records') ? 5 : resume?.sample ?? Number(host.getAttribute('sample') || 4));
        if(resume && !host.hasAttribute('no-records')){trendMode=resume.trend;render();requestAnimationFrame(()=>{if(host.isConnected)viewport.scrollTop=resume.scroll;});}
        this.mountReview();
    }
    disconnectedCallback(){this.review?.remove();}
}
customElements.define('guardian-growth-report', GuardianGrowthReport);
