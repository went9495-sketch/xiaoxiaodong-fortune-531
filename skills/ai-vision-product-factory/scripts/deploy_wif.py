#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GCP Workload Identity Federation (WIF) 自动化部署工具

功能：
  check      - 检查本地环境是否满足部署条件
  setup-gcp  - 自动执行所有 GCP 配置命令
  diagnose   - 诊断已部署的 API 端点

用法：
  uv run deploy_wif.py check
  uv run deploy_wif.py setup-gcp --project MY_PROJECT --vercel-slug MY_SLUG
  uv run deploy_wif.py diagnose --api-url https://my-app.vercel.app/api/health
"""

import argparse
import json
import subprocess
import sys
import urllib.request
import urllib.error


def run_cmd(cmd, capture=True, check=True):
    """执行 shell 命令并返回输出"""
    print(f"  ▶ 执行: {cmd}")
    try:
        result = subprocess.run(
            cmd, shell=True, capture_output=capture, text=True, check=check
        )
        if capture and result.stdout.strip():
            print(f"    ✅ {result.stdout.strip()[:200]}")
        return result
    except subprocess.CalledProcessError as e:
        print(f"    ❌ 命令失败: {e.stderr.strip()[:300] if e.stderr else str(e)}")
        if check:
            raise
        return e


# ============================================================
# 子命令：check - 环境前置检查
# ============================================================
def cmd_check(args):
    """检查本地环境是否满足部署条件"""
    print("\n🔍 环境前置检查\n" + "=" * 50)
    all_ok = True

    # 检查 gcloud
    print("\n1️⃣  检查 gcloud CLI...")
    r = run_cmd("gcloud --version", check=False)
    if r.returncode != 0:
        print("    ❌ gcloud 未安装！")
        print("    📖 安装指南: https://cloud.google.com/sdk/docs/install")
        all_ok = False
    else:
        print("    ✅ gcloud 已安装")

    # 检查 gcloud 登录状态
    print("\n2️⃣  检查 gcloud 登录状态...")
    r = run_cmd("gcloud auth list --filter=status:ACTIVE --format=value(account)", check=False)
    if r.returncode != 0 or not (r.stdout and r.stdout.strip()):
        print("    ❌ 未登录！请执行: gcloud auth login")
        all_ok = False
    else:
        print(f"    ✅ 已登录为: {r.stdout.strip()}")

    # 检查 git
    print("\n3️⃣  检查 Git...")
    r = run_cmd("git --version", check=False)
    if r.returncode != 0:
        print("    ❌ Git 未安装！")
        all_ok = False
    else:
        print("    ✅ Git 已安装")

    # 检查 Node.js
    print("\n4️⃣  检查 Node.js...")
    r = run_cmd("node --version", check=False)
    if r.returncode != 0:
        print("    ❌ Node.js 未安装！")
        all_ok = False
    else:
        print(f"    ✅ Node.js {r.stdout.strip()}")

    print("\n" + "=" * 50)
    if all_ok:
        print("🎉 所有检查通过！可以开始部署。")
    else:
        print("⚠️  部分检查未通过，请先解决上述问题。")
    
    return 0 if all_ok else 1


# ============================================================
# 子命令：setup-gcp - 自动配置 GCP WIF
# ============================================================
def cmd_setup_gcp(args):
    """自动执行所有 GCP WIF 配置命令"""
    project = args.project
    slug = args.vercel_slug
    pool_id = args.pool_id or "vercel-pool"
    provider_id = args.provider_id or "vercel-provider"
    sa_name = args.sa_name or "vercel-api-sa"
    sa_email = f"{sa_name}@{project}.iam.gserviceaccount.com"

    print(f"\n🚀 开始配置 GCP WIF")
    print(f"   项目 ID:        {project}")
    print(f"   Vercel Slug:    {slug}")
    print(f"   身份池 ID:      {pool_id}")
    print(f"   Provider ID:    {provider_id}")
    print(f"   服务账号:       {sa_email}")
    print("=" * 60)

    # 步骤 1：启用 API
    print("\n📦 步骤 1/7：启用必要的 GCP API...")
    print("   （开启身份凭证、安全令牌、AI 平台三个服务的大门）")
    run_cmd(f"gcloud services enable iamcredentials.googleapis.com sts.googleapis.com aiplatform.googleapis.com --project={project}")

    # 步骤 2：创建身份池
    print("\n🏊 步骤 2/7：创建工作负载身份池...")
    print("   （在 GCP 中创建一个"外来访客登记处"）")
    r = run_cmd(
        f'gcloud iam workload-identity-pools create {pool_id} '
        f'--location="global" '
        f'--display-name="Vercel 部署身份池" '
        f'--project={project}',
        check=False
    )
    if r.returncode != 0 and "ALREADY_EXISTS" in (r.stderr or ""):
        print("    ℹ️  身份池已存在，跳过创建")

    # 步骤 3：创建 OIDC Provider（最关键的一步！）
    print("\n🔑 步骤 3/7：创建 OIDC 身份提供商...")
    print(f"   ⚠️  关键：Issuer URL = https://oidc.vercel.com/{slug}")
    print("   （告诉 GCP：凡是出示来自该 Vercel 项目身份证的请求，我都认可）")
    r = run_cmd(
        f'gcloud iam workload-identity-pools providers create-oidc {provider_id} '
        f'--location="global" '
        f'--workload-identity-pool="{pool_id}" '
        f'--issuer-uri="https://oidc.vercel.com/{slug}" '
        f'--allowed-audiences="https://vercel.com/{slug}" '
        f'--attribute-mapping="google.subject=assertion.sub" '
        f'--project={project}',
        check=False
    )
    if r.returncode != 0 and "ALREADY_EXISTS" in (r.stderr or ""):
        print("    ℹ️  Provider 已存在，跳过创建")

    # 步骤 4：创建服务账号
    print("\n👤 步骤 4/7：创建服务账号...")
    print("   （创建一个"虚拟员工"，Vercel 代码会变身为它来使用 GCP）")
    r = run_cmd(
        f'gcloud iam service-accounts create {sa_name} '
        f'--display-name="Vercel API 服务账号" '
        f'--project={project}',
        check=False
    )
    if r.returncode != 0 and "ALREADY_EXISTS" in (r.stderr or ""):
        print("    ℹ️  服务账号已存在，跳过创建")

    # 步骤 5：授权 Vertex AI
    print("\n🎫 步骤 5/7：授权服务账号使用 Vertex AI...")
    print("   （给虚拟员工发一张"AI 平台使用许可证"）")
    run_cmd(
        f'gcloud projects add-iam-policy-binding {project} '
        f'--member="serviceAccount:{sa_email}" '
        f'--role="roles/aiplatform.user"',
        check=False
    )

    # 步骤 6：允许 Vercel 冒充服务账号
    print("\n🤝 步骤 6/7：授权身份池模拟服务账号...")
    print("   （正式允许来自 Vercel 的请求变身为虚拟员工）")
    # 先获取项目编号
    r = run_cmd(f'gcloud projects describe {project} --format="value(projectNumber)"')
    project_number = r.stdout.strip()
    
    run_cmd(
        f'gcloud iam service-accounts add-iam-policy-binding {sa_email} '
        f'--role="roles/iam.workloadIdentityUser" '
        f'--member="principalSet://iam.googleapis.com/projects/{project_number}/locations/global/workloadIdentityPools/{pool_id}/*" '
        f'--project={project}',
        check=False
    )

    # 步骤 7：输出环境变量配置
    print("\n📋 步骤 7/7：生成 Vercel 环境变量配置...")
    env_vars = {
        "GCP_PROJECT_ID": project,
        "GCP_PROJECT_NUMBER": project_number,
        "GCP_SERVICE_ACCOUNT_EMAIL": sa_email,
        "GCP_WORKLOAD_IDENTITY_POOL_ID": pool_id,
        "GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID": provider_id,
    }

    print("\n" + "=" * 60)
    print("🎉 GCP 配置完成！请在 Vercel 控制台设置以下环境变量：")
    print("=" * 60)
    for key, value in env_vars.items():
        print(f"  {key} = {value}")
    print("=" * 60)
    print("\n⚠️  设置完成后，请务必在 Vercel 中触发 Redeploy！")

    # 写入输出文件
    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            json.dump(env_vars, f, indent=2, ensure_ascii=False)
        print(f"\n📄 环境变量已保存到: {args.output}")

    return 0


# ============================================================
# 子命令：diagnose - 诊断已部署的 API
# ============================================================
def cmd_diagnose(args):
    """诊断已部署的 API 端点"""
    url = args.api_url
    print(f"\n🔬 诊断 API: {url}")
    print("=" * 50)

    try:
        req = urllib.request.Request(url, headers={"User-Agent": "WIF-Diagnose/1.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode())
            print(f"\n状态: {data.get('status', 'unknown')}")
            print(f"时间: {data.get('timestamp', 'N/A')}")

            env = data.get('env', {})
            print("\n环境变量检查:")
            all_ok = True
            for key, exists in env.items():
                icon = "✅" if exists else "❌"
                print(f"  {icon} {key}: {'已设置' if exists else '缺失！'}")
                if not exists:
                    all_ok = False

            if all_ok:
                print("\n🎉 所有环境变量已就位，部署应该正常工作！")
            else:
                print("\n⚠️  请在 Vercel 控制台补充缺失的环境变量，然后 Redeploy。")

    except urllib.error.HTTPError as e:
        print(f"\n❌ HTTP 错误 {e.code}: {e.reason}")
        try:
            body = e.read().decode()[:500]
            print(f"   响应: {body}")
        except Exception:
            pass
    except urllib.error.URLError as e:
        print(f"\n❌ 无法连接: {e.reason}")
        print("   请确认 URL 正确且部署已完成。")
    except Exception as e:
        print(f"\n❌ 未知错误: {e}")

    return 0


# ============================================================
# 主入口
# ============================================================
def main():
    parser = argparse.ArgumentParser(
        description="GCP WIF 自动化部署工具 — 从踩坑经验中提炼的一键配置方案",
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    sub = parser.add_subparsers(dest="command", help="可用命令")

    # check
    sub.add_parser("check", help="检查本地环境是否满足部署条件")

    # setup-gcp
    p_gcp = sub.add_parser("setup-gcp", help="自动配置 GCP WIF")
    p_gcp.add_argument("--project", required=True, help="GCP 项目 ID")
    p_gcp.add_argument("--vercel-slug", required=True, help="Vercel 项目 slug（控制台 Settings 中查看）")
    p_gcp.add_argument("--pool-id", default="vercel-pool", help="身份池 ID（默认: vercel-pool）")
    p_gcp.add_argument("--provider-id", default="vercel-provider", help="Provider ID（默认: vercel-provider）")
    p_gcp.add_argument("--sa-name", default="vercel-api-sa", help="服务账号名（默认: vercel-api-sa）")
    p_gcp.add_argument("--output", help="将环境变量配置输出到 JSON 文件")

    # diagnose
    p_diag = sub.add_parser("diagnose", help="诊断已部署的 API 端点")
    p_diag.add_argument("--api-url", required=True, help="健康检查 URL，如 https://my-app.vercel.app/api/health")

    args = parser.parse_args()

    if args.command == "check":
        sys.exit(cmd_check(args))
    elif args.command == "setup-gcp":
        sys.exit(cmd_setup_gcp(args))
    elif args.command == "diagnose":
        sys.exit(cmd_diagnose(args))
    else:
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
