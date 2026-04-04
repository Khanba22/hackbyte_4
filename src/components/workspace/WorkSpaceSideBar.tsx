"use client";
import React from "react";
import {
  Square,
  Circle,
  PenTool,
  Palette,
  Container,
  FunctionSquareIcon,
  Lock,
  File,
} from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { Toggle } from "@/UI/Toggle";
import { Dropdown } from "@/UI/DropDown";

const WorkSpaceSideBar = () => {
  const { addAuthentication, metaData, updateMetaData } = useFlow();
  const fileStorageOptions: (
    | "S3"
    | "Firebase ( Not Available )"
    | "Google Cloud"
    | "Azure File Storage"
    | "Others"
  )[] = [
    "S3",
    "Firebase ( Not Available )",
    "Google Cloud",
    "Azure File Storage",
    "Others",
  ];

  const handleStorageSelect = (storage: typeof metaData.storageType) => {
    updateMetaData({
      ...metaData,
      storageType: storage,
    });
  };

  return (
    <div className="h-full w-full bg-gray-50 flex flex-col">
      {/* Tools section */}
      <div className="p-4">
        <h2 className="text-sm font-medium text-gray-500 mb-3">TOOLS</h2>
        <div className="space-y-2">
          <div className="w-full">
            <details className="w-full" open={metaData.authentication}>
              <summary
                className="flex items-center w-full p-2 rounded-md hover:bg-gray-200 text-gray-700 cursor-pointer"
                onClick={(e) => {
                  e.preventDefault();
                  updateMetaData({
                    ...metaData,
                    authentication: !metaData.authentication,
                  });
                }}
              >
                <span className="mr-3 text-gray-500">
                  <Lock size={16} />
                </span>
                <Toggle
                  label="Authentication"
                  checked={metaData.authentication}
                  onChange={() => {
                    updateMetaData({
                      ...metaData,
                      authentication: !metaData.authentication,
                    });
                  }}
                />
              </summary>
              {metaData.authentication && (
                <div className="flex flex-col w-full mt-2 space-y-2">
                  <div className="w-full p-2 bg-gray-100 rounded">
                    <Toggle
                      className="pl-6 text-xs"
                      label="Email & Password"
                      checked={metaData.authenticationMethods.emailPassword}
                      onChange={(value) => {
                        updateMetaData({
                          ...metaData,
                          authenticationMethods: {
                            ...metaData.authenticationMethods,
                            emailPassword: value,
                          },
                        });
                      }}
                    />
                  </div>
                  <div className="w-full p-2 bg-gray-100 rounded">
                    <Toggle
                      className="pl-6 text-xs"
                      label="Google Auth"
                      checked={metaData.authenticationMethods.googleAuth}
                      onChange={(value) => {
                        updateMetaData({
                          ...metaData,
                          authenticationMethods: {
                            ...metaData.authenticationMethods,
                            googleAuth: value,
                          },
                        });
                      }}
                    />
                  </div>
                </div>
              )}
            </details>
          </div>
          <div className="w-full">
            <details className="w-full" open={metaData.fileStorage}>
              <summary
                className="flex items-center w-full p-2 rounded-md hover:bg-gray-200 text-gray-700 cursor-pointer"
                onClick={(e) => {
                  e.preventDefault();
                  updateMetaData({
                    ...metaData,
                    fileStorage: !metaData.fileStorage,
                  });
                }}
              >
                <span className="mr-3 text-gray-500">
                  <File size={16} />
                </span>
                <Toggle
                  label="File Storage"
                  checked={metaData.fileStorage}
                  onChange={() => {
                    updateMetaData({
                      ...metaData,
                      fileStorage: !metaData.fileStorage,
                    });
                  }}
                />
              </summary>
              {metaData.fileStorage && (
                <div className="flex flex-col w-full mt-2 space-y-2">
                  <Dropdown
                    className={"w-full"}
                    selected={metaData.storageType}
                    options={fileStorageOptions}
                    onSelect={handleStorageSelect}
                  />
                </div>
              )}
            </details>
          </div>
          {[
            { icon: <Container size={16} />, label: "Models" },
            { icon: <FunctionSquareIcon size={16} />, label: "Functions" },
            {
              icon: <Lock size={16} />,
              label: "Add Authentication",
              onclick: () => {
                addAuthentication();
              },
            },
            { icon: <Square size={16} />, label: "Shapes" },
            { icon: <Circle size={16} />, label: "Icons" },
            { icon: <PenTool size={16} />, label: "Draw" },
            { icon: <Palette size={16} />, label: "Colors" },
          ].map((item, index) => (
            <button
              onClick={item.onclick}
              key={index}
              className="flex items-center w-full p-2 rounded-md hover:bg-gray-200 text-gray-700"
              type="button"
            >
              <span className="mr-3 text-gray-500">{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent section */}
      <div className="p-4 border-t border-gray-200 mt-2">
        <h2 className="text-sm font-medium text-gray-500 mb-3">RECENT</h2>
        <div className="space-y-2">
          {["Project Alpha", "Homepage Design", "Logo Concepts"].map(
            (item, index) => (
              <div
                key={index}
                className="p-2 text-sm text-gray-700 hover:bg-gray-200 rounded-md cursor-pointer"
              >
                {item}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkSpaceSideBar;
