//
// Asset DB Object
// Copyright 2026 OutClimb
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// 	http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

package store

import (
	"bytes"
	"context"
	"encoding/base64"
	"errors"
	"log/slog"
	"net/url"
	"path"
	"strings"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/aws/aws-sdk-go-v2/service/s3/types"
	"gorm.io/gorm"
)

var ErrAssetNotFound = errors.New("asset not found")

type Asset struct {
	StandardAudit
	FileName string `gorm:"uniqueIndex;not null;size:255"`
	Key      string `gorm:"uniqueIndex;not null;size:64"`
}

func (s *storeLayer) CreateAsset(createdBy, filename, contentType, key, data string) (*Asset, error) {
	// Upload data to bucket
	byteData, err := base64.StdEncoding.DecodeString(data)
	if err != nil {
		slog.Error(
			"Bad data input",
			"layer", "store",
			"entity", "asset",
			"filename", filename,
			"key", key,
		)
		return nil, errors.New("bad request")
	}

	input := &s3.PutObjectInput{
		Bucket:      aws.String(s.storageConfig.Bucket),
		Key:         aws.String(strings.TrimRight(s.storageConfig.Prefix, "/") + "/" + key),
		Body:        bytes.NewReader(byteData),
		ContentType: aws.String(contentType),
		ACL:         types.ObjectCannedACLPublicRead,
	}

	_, err = s.s3.PutObject(context.TODO(), input)
	if err != nil {
		slog.Error(
			"Unable to upload asset",
			"layer", "store",
			"entity", "asset",
			"bucket", s.storageConfig.Bucket,
			"key", strings.TrimRight(s.storageConfig.Prefix, "/")+"/"+key,
			"error", err,
		)
		return nil, err
	}

	// Add to database
	asset := Asset{
		FileName: filename,
		Key:      key,
	}

	asset.CreatedBy = createdBy
	asset.UpdatedBy = createdBy

	if result := s.db.Create(&asset); result.Error != nil {
		return nil, result.Error
	}

	return &asset, nil
}

func (s *storeLayer) DeleteAsset(id uint) error {
	asset, err := s.GetAsset(id)
	if err != nil {
		return err
	}

	return s.db.Transaction(func(tx *gorm.DB) error {
		if result := tx.Unscoped().Delete(&Asset{}, id); result.Error != nil {
			return result.Error
		}

		return s.deleteAssetObject(asset.Key)
	})
}

func (s *storeLayer) deleteAssetObject(key string) error {
	objectKey := strings.TrimRight(s.storageConfig.Prefix, "/") + "/" + key

	input := &s3.DeleteObjectInput{
		Bucket: aws.String(s.storageConfig.Bucket),
		Key:    aws.String(objectKey),
	}

	if _, err := s.s3.DeleteObject(context.TODO(), input); err != nil {
		slog.Error(
			"Unable to delete asset",
			"layer", "store",
			"entity", "asset",
			"bucket", s.storageConfig.Bucket,
			"key", objectKey,
			"error", err,
		)
		return err
	}

	return nil
}

func (s *storeLayer) FindAsset(fileName string) (string, error) {
	asset := Asset{}

	if result := s.db.First(&asset, "file_name = ?", fileName); result.Error != nil {
		return "", result.Error
	}

	assetUrl, err := url.Parse(s.storageConfig.Endpoint)
	if err != nil {
		slog.Error(
			"Unable to parse storage endpoint",
			"layer", "store",
			"entity", "asset",
			"endpoint", s.storageConfig.Endpoint,
			"error", err,
		)
		return "", err
	}
	assetUrl.Host = s.storageConfig.Bucket + "." + assetUrl.Host
	assetUrl.Path = path.Join(assetUrl.Path, s.storageConfig.Prefix, asset.Key)

	return assetUrl.String(), nil
}

func (s *storeLayer) GetAllAssets() (*[]Asset, error) {
	assets := []Asset{}

	if result := s.db.Find(&assets); result.Error != nil {
		return &[]Asset{}, result.Error
	}

	return &assets, nil
}

func (s *storeLayer) GetAsset(id uint) (*Asset, error) {
	asset := Asset{}

	if result := s.db.First(&asset, id); result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return &Asset{}, ErrAssetNotFound
		}
		return &Asset{}, result.Error
	}

	return &asset, nil
}

func (s *storeLayer) UpdateAsset(id uint, updatedBy, filename, contentType, data string) (*Asset, error) {
	asset, err := s.GetAsset(id)
	if err != nil {
		slog.Error(
			"Unable to get asset",
			"layer", "store",
			"entity", "asset",
			"assetId", id,
			"error", err,
		)
		return nil, err
	}

	asset.UpdatedBy = updatedBy
	asset.FileName = filename

	if len(data) != 0 {
		byteData, err := base64.StdEncoding.DecodeString(data)
		if err != nil {
			slog.Error(
				"Bad data input",
				"layer", "store",
				"entity", "asset",
				"filename", filename,
				"key", asset.Key,
				"error", err,
			)
			return nil, errors.New("bad request")
		}

		input := &s3.PutObjectInput{
			Bucket:      aws.String(s.storageConfig.Bucket),
			Key:         aws.String(strings.TrimRight(s.storageConfig.Prefix, "/") + "/" + asset.Key),
			Body:        bytes.NewReader(byteData),
			ContentType: aws.String(contentType),
			ACL:         types.ObjectCannedACLPublicRead,
		}

		_, err = s.s3.PutObject(context.TODO(), input)
		if err != nil {
			slog.Error(
				"Unable to upload asset",
				"layer", "store",
				"entity", "asset",
				"bucket", s.storageConfig.Bucket,
				"key", strings.TrimRight(s.storageConfig.Prefix, "/")+"/"+asset.Key,
				"error", err,
			)
			return nil, err
		}
	}

	if result := s.db.Save(&asset); result.Error != nil {
		return nil, result.Error
	}

	return asset, nil
}
