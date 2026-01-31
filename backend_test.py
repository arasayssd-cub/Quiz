#!/usr/bin/env python3
"""
Backend API Testing for Personal Budget Management App
Tests all endpoints including Google Sheets integration
"""

import requests
import sys
import json
from datetime import datetime, timezone
import time

class BudgetAPITester:
    def __init__(self, base_url="https://gsheet-finance.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
            self.failed_tests.append({"test": name, "error": details})
    
    def test_root_endpoint(self):
        """Test root API endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'No message')}"
            self.log_test("Root Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("Root Endpoint", False, str(e))
            return False
    
    def test_login_valid_credentials(self):
        """Test login with valid credentials"""
        try:
            payload = {
                "username": "Arasay",
                "password": "bilancio2025"
            }
            response = requests.post(f"{self.api_url}/auth/login", json=payload, timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                success = data.get("success", False)
                details += f", Success: {success}, Message: {data.get('message', '')}"
            self.log_test("Login Valid Credentials", success, details)
            return success
        except Exception as e:
            self.log_test("Login Valid Credentials", False, str(e))
            return False
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        try:
            payload = {
                "username": "wrong",
                "password": "wrong"
            }
            response = requests.post(f"{self.api_url}/auth/login", json=payload, timeout=10)
            success = response.status_code == 401
            details = f"Status: {response.status_code} (Expected 401)"
            self.log_test("Login Invalid Credentials", success, details)
            return success
        except Exception as e:
            self.log_test("Login Invalid Credentials", False, str(e))
            return False
    
    def test_google_sheets_download(self):
        """Test Google Sheets data download"""
        try:
            response = requests.get(f"{self.api_url}/sync/download", timeout=30)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                success = data.get("success", False)
                details += f", Success: {success}"
                if data.get("data"):
                    details += f", Has Data: True"
                else:
                    details += f", Has Data: False, Error: {data.get('error', 'No error')}"
            self.log_test("Google Sheets Download", success, details)
            return success, response.json() if success else {}
        except Exception as e:
            self.log_test("Google Sheets Download", False, str(e))
            return False, {}
    
    def test_google_sheets_upload(self):
        """Test Google Sheets data upload"""
        try:
            # Sample data structure
            sample_data = {
                "timestamp": int(datetime.now(timezone.utc).timestamp() * 1000),
                "data": {
                    "entrate": [],
                    "spese": [],
                    "risparmi": [],
                    "obiettivi": [],
                    "bollette": [],
                    "note": [],
                    "categorieEntrate": ["Stipendio", "Bonus", "Freelance", "Investimenti", "Rimborsi", "Altro"],
                    "categorieSpese": ["Alimentari", "Trasporti", "Bollette", "Abbonamenti", "Salute", "Svago", "Shopping", "Casa", "Altro"]
                }
            }
            
            response = requests.post(f"{self.api_url}/sync/upload", json=sample_data, timeout=30)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                success = data.get("success", False)
                details += f", Success: {success}, Message: {data.get('message', '')}"
            self.log_test("Google Sheets Upload", success, details)
            return success
        except Exception as e:
            self.log_test("Google Sheets Upload", False, str(e))
            return False
    
    def test_delete_item_sync(self):
        """Test delete item and sync functionality"""
        try:
            payload = {
                "item_type": "entrate",
                "item_id": "test-id-123"
            }
            response = requests.post(f"{self.api_url}/sync/delete-item", json=payload, timeout=30)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                success = data.get("success", False)
                details += f", Success: {success}, Message: {data.get('message', '')}"
            self.log_test("Delete Item and Sync", success, details)
            return success
        except Exception as e:
            self.log_test("Delete Item and Sync", False, str(e))
            return False
    
    def test_local_backup_save(self):
        """Test local backup save"""
        try:
            sample_data = {
                "timestamp": int(datetime.now(timezone.utc).timestamp() * 1000),
                "data": {
                    "entrate": [],
                    "spese": [],
                    "risparmi": [],
                    "obiettivi": [],
                    "bollette": [],
                    "note": [],
                    "categorieEntrate": ["Test"],
                    "categorieSpese": ["Test"]
                }
            }
            
            response = requests.post(f"{self.api_url}/backup/save", json=sample_data, timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                success = data.get("success", False)
                details += f", Success: {success}, Message: {data.get('message', '')}"
            self.log_test("Local Backup Save", success, details)
            return success
        except Exception as e:
            self.log_test("Local Backup Save", False, str(e))
            return False
    
    def test_local_backup_load(self):
        """Test local backup load"""
        try:
            response = requests.get(f"{self.api_url}/backup/load", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                success = data.get("success", False)
                details += f", Success: {success}"
                if data.get("data"):
                    details += f", Has Backup Data: True"
                else:
                    details += f", Has Backup Data: False"
            self.log_test("Local Backup Load", success, details)
            return success
        except Exception as e:
            self.log_test("Local Backup Load", False, str(e))
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Backend API Tests for Personal Budget Management App")
        print(f"📍 Testing API: {self.api_url}")
        print("=" * 60)
        
        # Basic connectivity
        if not self.test_root_endpoint():
            print("❌ Root endpoint failed - stopping tests")
            return False
        
        # Authentication tests
        self.test_login_valid_credentials()
        self.test_login_invalid_credentials()
        
        # Google Sheets integration tests
        download_success, download_data = self.test_google_sheets_download()
        if download_success:
            print(f"📊 Google Sheets data structure: {list(download_data.get('data', {}).get('data', {}).keys()) if download_data.get('data', {}).get('data') else 'No data structure'}")
        
        self.test_google_sheets_upload()
        self.test_delete_item_sync()
        
        # Local backup tests
        self.test_local_backup_save()
        self.test_local_backup_load()
        
        # Summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"  - {test['test']}: {test['error']}")
        
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"✅ Success Rate: {success_rate:.1f}%")
        
        return success_rate >= 80  # Consider 80%+ as passing

def main():
    tester = BudgetAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())