#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AI 视觉产品自动化脚手架生成器

功能：
  根据指定的模板和配置，一键生成前后端全栈项目结构。

用法：
  uv run scaffold.py init --type palm-reading --style dark-mystery --monetize ad-share --output ./my-fortune-app
"""

import argparse
import os
import shutil
import sys
from pathlib import Path


def create_dir(path):
    """创建目录如果不存在"""
    Path(path).mkdir(parents=True, exist_ok=True)
    print(f"📁 创建目录: {path}")


def write_file(path, content):
    """写入文件"""
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content.strip() + "\n")
    print(f"📄 创建文件: {path}")


def copy_template(template_path, dest_path, replacements=None):
    """复制模板并应用替换"""
    if not os.path.exists(template_path):
        print(f"⚠️ 警告: 模板 {template_path} 不存在，跳过。")
        return

    with open(template_path, 'r', encoding='utf-8') as f:
        content = f.read()

    if replacements:
        for k, v in replacements.items():
            content = content.replace(k, v)

    with open(dest_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"📄 生成文件 (基于模板): {dest_path}")


def cmd_init(args):
    """初始化项目"""
    out_dir = Path(args.output).resolve()
    print(f"\n🏗️  开始生成 AI 视觉产品项目骨架")
    print(f"   产品类型:   {args.type}")
    print(f"   变现模式:   {args.monetize}")
    print(f"   UI 风格:    {args.style}")
    print(f"   输出目录:   {out_dir}")
    print("=" * 60 + "\n")

    if out_dir.exists() and any(out_dir.iterdir()):
        print("❌ 输出目录不为空，请选择一个新的目录，或先清空该目录。")
        return 1

    # 创建基础目录
    create_dir(out_dir)
    create_dir(out_dir / "api")
    create_dir(out_dir / "shared")
    
    # 确定产品目录名
    product_dir = args.type if args.type in ['palm-reading', 'face-reading'] else 'ai-vision'
    create_dir(out_dir / product_dir)

    # ==========================================
    # 获取模板路径 (相对于脚本所在目录的父目录)
    # ==========================================
    script_dir = Path(__file__).parent.resolve()
    skill_dir = script_dir.parent
    templates_dir = skill_dir / "templates"
    refs_dir = skill_dir / "references"

    # ==========================================
    # 生成后端 (api/index.js)
    # ==========================================
    # 在实际技能执行中，这里会读取 templates/api_index_wif.js
    # 并根据 args.type 从 prompt_templates.md 中提取对应的 Prompt 注入
    # 为保持演示简洁，这里直接复制模板，在注释中预留注入点
    
    api_dest = out_dir / "api" / "index.js"
    replacements = {
        "{PRODUCT_PROMPTS}": f"// TODO: 这里应注入来自 references/prompt_templates.md 的 {args.type} 分析提示词",
        "{PRODUCT_ROUTES}": f"// TODO: 这里应实现针对 {args.type} 的具体路由逻辑"
    }
    
    template_api = templates_dir / "api_index_wif.js"
    if template_api.exists():
        copy_template(template_api, api_dest, replacements)
    else:
        # Fallback
        write_file(api_dest, f"// {args.type} Backend Entry\nmodule.exports = require('express')();")

    # ==========================================
    # 生成配置文件
    # ==========================================
    project_name = out_dir.name
    pkg_replacements = {
        "{PROJECT_NAME}": project_name,
        "{PROJECT_DESCRIPTION}": f"AI Vision Product: {args.type}"
    }
    
    copy_template(templates_dir / "package.json", out_dir / "package.json", pkg_replacements)
    copy_template(templates_dir / "vercel.json", out_dir / "vercel.json")

    # .gitignore
    gitignore_content = """
node_modules/
.env
.vercel/
.DS_Store
"""
    write_file(out_dir / ".gitignore", gitignore_content)

    # ==========================================
    # 生成前端骨架 (简化版)
    # ==========================================
    # 根据 UI 风格设定主色调
    color_scheme = {
        'dark-mystery': 'background: #111; color: #fff; accent: #e50914;',
        'zen-healing': 'background: #f5f5f5; color: #333; accent: #66cdaa;',
        'tech-minimal': 'background: #fff; color: #1a1a1a; accent: #0070f3;'
    }.get(args.style, 'background: #fff; color: #333; accent: #000;')

    index_html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>赛博算命工厂 - {args.type}</title>
    <style>
        body {{ {color_scheme} font-family: system-ui, sans-serif; }}
        .container {{ padding: 20px; max-width: 600px; margin: 0 auto; }}
        button {{ background: var(--accent); color: white; padding: 10px 20px; border: none; border-radius: 5px; }}
    </style>
</head>
<body>
    <div class="container">
        <h1>{args.type} 分析器</h1>
        <p>变现模式: {args.monetize}</p>
        <p>UI 风格: {args.style}</p>
        <input type="file" id="imageInput" accept="image/*" capture="environment">
        <button id="analyzeBtn">开始分析</button>
        <div id="result"></div>
    </div>
    <script src="app.js"></script>
</body>
</html>
"""
    write_file(out_dir / product_dir / "index.html", index_html)
    write_file(out_dir / product_dir / "app.js", "// TODO: 实现前端上传与调用 /api/analyze 逻辑")
    
    # 共享资源
    write_file(out_dir / "shared" / "quota.js", "// TODO: 实现每日免费次数与限制逻辑")
    if 'share' in args.monetize:
        write_file(out_dir / "shared" / "share.js", "// TODO: 实现生成海报与分享解锁逻辑")
    if 'ad' in args.monetize:
        write_file(out_dir / "shared" / "ad.js", "// TODO: 实现穿山甲/优量汇广告接入逻辑")

    print("\n" + "=" * 60)
    print(f"🎉 项目骨架生成成功！位于: {out_dir}")
    print("\n下一步操作建议：")
    print(f"  1. cd {out_dir}")
    print("  2. npm install")
    print("  3. 按照 references/gcp_wif_checklist.md 准备部署配置")
    print("  4. 运行 uv run scripts/deploy_wif.py setup-gcp --project YOUR_PROJECT --vercel-slug YOUR_SLUG")
    print("=" * 60)
    
    return 0


def main():
    parser = argparse.ArgumentParser(
        description="赛博算命工厂 · 项目脚手架生成器",
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    sub = parser.add_subparsers(dest="command", help="可用命令")

    p_init = sub.add_parser("init", help="初始化全新的 AI 视觉产品项目")
    p_init.add_argument("--type", required=True, choices=['palm-reading', 'face-reading', 'beauty-score', 'pet-id', 'custom'], help="产品类型")
    p_init.add_argument("--style", required=True, choices=['dark-mystery', 'zen-healing', 'tech-minimal', 'warm-retro'], help="UI 风格偏好")
    p_init.add_argument("--monetize", required=True, choices=['free', 'ad-share', 'freemium', 'paid'], help="变现模式")
    p_init.add_argument("--output", required=True, help="输出目录路径 (如 ./my-fortune-app)")

    args = parser.parse_args()

    if args.command == "init":
        sys.exit(cmd_init(args))
    else:
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
